FROM python:3.12-slim

RUN apt-get update && apt-get install -y curl build-essential python3 make g++ ffmpeg && \
    curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && \
    apt-get install -y nodejs && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

RUN pip install uv
COPY back/pyproject.toml back/uv.lock ./
RUN uv sync --frozen --no-dev

COPY . .

ENV PRIVATE_KEY="0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80"
ENV SSAFY_RPC_URL="http://127.0.0.1:8545"

RUN cd blockchain && \
    npm install && \
    npx hardhat clean && \
    npx hardhat compile

ENV PATH="/app/.venv/bin:$PATH"

WORKDIR /app/back
CMD ["gunicorn", "config.wsgi:application", "--bind", "0.0.0.0:8000"]