GRANT SELECT, UPDATE(password, session_version) ON radius.user TO 'api'@'%';
GRANT EXECUTE ON PROCEDURE radius.sp_create_user TO 'api'@'%';
GRANT EXECUTE ON PROCEDURE radius.sp_update_user TO 'api'@'%';
GRANT EXECUTE ON PROCEDURE radius.sp_delete_user TO 'api'@'%';

GRANT SELECT ON radius.radcheck TO 'radius'@'%';
GRANT SELECT ON radius.radreply TO 'radius'@'%';
GRANT SELECT ON radius.radgroupcheck TO 'radius'@'%';
GRANT SELECT ON radius.radgroupreply TO 'radius'@'%';
GRANT SELECT ON radius.radusergroup TO 'radius'@'%';
GRANT SELECT, INSERT, UPDATE ON radius.radacct TO 'radius'@'%';
GRANT SELECT, INSERT, UPDATE ON radius.nasreload TO 'radius'@'%';
GRANT SELECT ON radius.nas TO 'radius'@'%';
