FROM node:latest
RUN apt-get update && apt-get install -y --no-install-recommends eapoltest && rm -rf /var/lib/apt/lists/*
COPY check.sh /check.sh
ENTRYPOINT ["/bin/sh", "/check.sh"]
