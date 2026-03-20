FROM python:3.12-slim

RUN apt-get update && apt-get install -y nodejs npm && rm -rf /var/lib/apt/lists/*

WORKDIR /app

RUN pip install uv
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev

COPY . .

RUN cd blockchain && \
    npm install && \
    touch .env && \
    npx hardhat compile

ENV PATH="/app/.venv/bin:$PATH"

CMD ["gunicorn", "config.wsgi:application", "--bind", "0.0.0.0:8000"]