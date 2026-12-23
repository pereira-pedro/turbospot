FROM alpine:latest
RUN apk add --no-cache openssl
COPY generate.sh /opt/generate.sh
ENTRYPOINT ["/bin/sh", "/opt/generate.sh"]
