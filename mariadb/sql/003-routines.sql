CREATE USER IF NOT EXISTS 'routine_owner'@'localhost' ACCOUNT LOCK;
GRANT SELECT, INSERT, UPDATE, DELETE ON radius.user TO 'routine_owner'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE ON radius.radcheck TO 'routine_owner'@'localhost';
GRANT SELECT, UPDATE, DELETE ON radius.radreply TO 'routine_owner'@'localhost';
GRANT SELECT, UPDATE, DELETE ON radius.radusergroup TO 'routine_owner'@'localhost';

DELIMITER //
CREATE OR REPLACE DEFINER='routine_owner'@'localhost' PROCEDURE sp_create_user(
  IN p_name varchar(64), IN p_login varchar(16), IN p_type varchar(16),
  IN p_network varchar(253), IN p_admin varchar(255))
BEGIN
  DECLARE new_id int;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; RESIGNAL; END;
  START TRANSACTION;
  IF EXISTS (SELECT 1 FROM radcheck WHERE username=p_login)
    OR EXISTS (SELECT 1 FROM radreply WHERE username=p_login)
    OR EXISTS (SELECT 1 FROM radusergroup WHERE username=p_login) THEN
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO=30001, MESSAGE_TEXT='Duplicate network login';
  END IF;
  INSERT INTO user(fullname,login,type,password) VALUES(p_name,p_login,p_type,COALESCE(p_admin,''));
  SET new_id=LAST_INSERT_ID();
  IF p_network IS NOT NULL THEN
    INSERT INTO radcheck(username,attribute,op,value)
      VALUES(p_login,'SSHA2-256-Password',':=',p_network);
  END IF;
  COMMIT;
  SELECT new_id AS id;
END//

-- Internal only. The caller owns the transaction and locks the account.
CREATE OR REPLACE DEFINER='routine_owner'@'localhost' PROCEDURE sp_change_password(
  IN p_login varchar(16), IN p_network varchar(253))
BEGIN
  IF EXISTS (SELECT 1 FROM radcheck WHERE username=p_login AND attribute='SSHA2-256-Password') THEN
    UPDATE radcheck SET value=p_network
      WHERE username=p_login AND attribute='SSHA2-256-Password' AND op=':=';
    IF ROW_COUNT() <> 1 THEN
      SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO=30003, MESSAGE_TEXT='Inconsistent network account';
    END IF;
  ELSE
    INSERT INTO radcheck(username,attribute,op,value)
      VALUES(p_login,'SSHA2-256-Password',':=',p_network);
  END IF;
END//

CREATE OR REPLACE DEFINER='routine_owner'@'localhost' PROCEDURE sp_update_user(
  IN p_id int, IN p_name varchar(64), IN p_login varchar(16), IN p_type varchar(16),
  IN p_network varchar(253), IN p_admin varchar(255))
BEGIN
  DECLARE old_login, old_type varchar(16);
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; RESIGNAL; END;
  START TRANSACTION;
  SELECT login,type INTO old_login,old_type FROM user WHERE id=p_id FOR UPDATE;
  IF old_login IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO=30002, MESSAGE_TEXT='Missing account';
  END IF;
  IF old_type <> 'admin' AND p_type='admin' AND p_admin IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO=30003, MESSAGE_TEXT='Promotion requires a new password';
  END IF;
  IF BINARY old_login <> BINARY p_login THEN
    IF old_login <> p_login AND (
      EXISTS (SELECT 1 FROM radcheck WHERE username=p_login)
      OR EXISTS (SELECT 1 FROM radreply WHERE username=p_login)
      OR EXISTS (SELECT 1 FROM radusergroup WHERE username=p_login)) THEN
      SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO=30001, MESSAGE_TEXT='Duplicate network login';
    END IF;
    UPDATE radcheck SET username=p_login WHERE username=old_login;
    UPDATE radreply SET username=p_login WHERE username=old_login;
    UPDATE radusergroup SET username=p_login WHERE username=old_login;
    -- Keep historic radacct, including sessions still awaiting a stop.
  END IF;
  IF p_network IS NOT NULL THEN
    CALL sp_change_password(p_login,p_network);
  ELSEIF p_type <> 'admin' AND NOT EXISTS (
    SELECT 1 FROM radcheck WHERE username=p_login AND attribute='SSHA2-256-Password'
  ) THEN
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO=30003, MESSAGE_TEXT='Network password required';
  END IF;
  UPDATE user SET fullname=p_name, login=p_login, type=p_type,
    password=IF(p_type='admin',COALESCE(p_admin,password),''),
    session_version=session_version + (old_type<>p_type OR p_admin IS NOT NULL)
    WHERE id=p_id;
  COMMIT;
END//

CREATE OR REPLACE DEFINER='routine_owner'@'localhost' PROCEDURE sp_delete_user(IN p_id int)
BEGIN
  DECLARE old_login varchar(16);
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; RESIGNAL; END;
  START TRANSACTION;
  SELECT login INTO old_login FROM user WHERE id=p_id FOR UPDATE;
  IF old_login IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MYSQL_ERRNO=30002, MESSAGE_TEXT='Missing account';
  END IF;
  DELETE FROM radcheck WHERE username=old_login;
  DELETE FROM radreply WHERE username=old_login;
  DELETE FROM radusergroup WHERE username=old_login;
  DELETE FROM user WHERE id=p_id;
  COMMIT;
END//
DELIMITER ;

GRANT EXECUTE ON PROCEDURE radius.sp_change_password TO 'routine_owner'@'localhost';
GRANT EXECUTE ON PROCEDURE radius.sp_create_user TO 'routine_owner'@'localhost';
GRANT EXECUTE ON PROCEDURE radius.sp_update_user TO 'routine_owner'@'localhost';
GRANT EXECUTE ON PROCEDURE radius.sp_delete_user TO 'routine_owner'@'localhost';
