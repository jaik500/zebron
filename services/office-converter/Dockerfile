# PowerPoint to PDF for My documents. See README.md.
FROM node:24-bookworm-slim

# Impress only. The fonts stand in for the ones Office uses (Carlito for
# Calibri, Caladea for Cambria, Liberation for Arial and Times New Roman).
RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    libreoffice-impress fonts-crosextra-carlito fonts-crosextra-caladea \
    fonts-liberation fonts-dejavu-core fonts-noto-core \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY server.mjs converter.mjs ./

# Files come from people: never run as root.
USER node
ENV HOME=/tmp
CMD ["node", "server.mjs"]
