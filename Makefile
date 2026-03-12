SHELL := /bin/bash

## Build and test everything
.PHONY: all
all: build test

## Build Anchor program(s)
.PHONY: build
build:
	cargo build

## Run Rust tests (workspace)
.PHONY: test-rust
test-rust:
	cargo test

## Run TypeScript tests (backend)
.PHONY: test-ts
test-ts:
	cd app && npm install && npm test

## Run all tests
.PHONY: test
test: test-rust test-ts

## Run backend demo
.PHONY: run-backend
run-backend:
	cd app && npm install && npx ts-node src/index.ts

## Build backend Docker image
.PHONY: docker-build
docker-build:
	docker build -t defi-vault-backend .

## Run backend via docker-compose (detached)
.PHONY: docker-up
docker-up:
	docker-compose up -d --build

## Stop docker-compose stack
.PHONY: docker-down
docker-down:
	docker-compose down

## Create local .env from example (if it doesn't exist)
.PHONY: env
env:
	@if [ ! -f .env ]; then cp .env.example .env; echo "Created .env from .env.example"; else echo ".env already exists"; fi


