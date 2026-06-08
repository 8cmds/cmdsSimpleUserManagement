export class E2eError extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class NavigationError extends E2eError {
  constructor(
    public readonly expectedUrl: string,
    public readonly actualUrl: string
  ) {
    super(
      `Expected navigation to "${expectedUrl}" but ended up at "${actualUrl}". ` +
        `Check server status or credentials.`
    );
  }
}

export class PageLoadError extends E2eError {
  constructor(
    public readonly pageName: string,
    cause: string
  ) {
    super(`"${pageName}" failed to load: ${cause}`);
  }
}

export class ElementNotFoundError extends E2eError {
  constructor(
    public readonly element: string,
    public readonly context: string
  ) {
    super(`Element not found — ${element} (in ${context})`);
  }
}

export class ModalStateError extends E2eError {
  constructor(
    public readonly modalName: string,
    public readonly expectedState: 'open' | 'closed',
    cause: string
  ) {
    super(`${modalName}: expected to be ${expectedState} — ${cause}`);
  }
}

export class ApiError extends E2eError {
  constructor(
    public readonly operation: string,
    public readonly serverMessage: string
  ) {
    super(`API [${operation}] failed: ${serverMessage}`);
  }
}
