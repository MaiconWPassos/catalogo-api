import { NextFunction, Request, Response } from "express";
import { vi } from "vitest";

export interface MockResponse extends Response {
  statusCode: number;
  headers: Record<string, string>;
  body: unknown;
}

export function createResponse(): MockResponse {
  const response = {
    statusCode: 200,
    headers: {} as Record<string, string>,
    body: undefined as unknown,
    setHeader(name: string, value: string) {
      this.headers[name] = value;
    },
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
    send() {
      return this;
    },
  };

  return response as MockResponse;
}

export function createRequest(overrides: Partial<Request> = {}): Request {
  return {
    params: {},
    query: {},
    body: {},
    ...overrides,
  } as Request;
}

export function createNext(): NextFunction {
  return vi.fn() as unknown as NextFunction;
}

export function createUseCase<TExecute extends (...args: never[]) => unknown>(
  execute?: TExecute
) {
  return {
    execute: execute ?? vi.fn(),
  };
}
