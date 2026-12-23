FROM freeradius/freeradius-server:latest
WORKDIR /etc/freeradius
COPY config/ ./turbospot/
RUN ln -sf ../turbospot/sql mods-enabled/sql && ln -sf ../turbospot/eap mods-enabled/eap \
    && ln -sf ../turbospot/default sites-enabled/default \
    && ln -sf ../turbospot/inner-tunnel sites-enabled/inner-tunnel \
    && cp turbospot/clients.conf clients.conf \
    && printf '%s\n' '$INCLUDE /run/radius-private/realm.conf' > proxy.conf \
    && sed -i 's|^sql_user_name = .*|sql_user_name = "%{%{Stripped-User-Name}:-%{User-Name}}"|' mods-config/sql/main/mysql/queries.conf
COPY start.sh /opt/start.sh
ENTRYPOINT ["/bin/sh", "/opt/start.sh"]
