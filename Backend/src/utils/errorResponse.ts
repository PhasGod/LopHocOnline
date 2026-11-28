class ErrorResponse extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    // Đảm bảo prototype chain hoạt động đúng khi kế thừa Error trong TypeScript
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export default ErrorResponse;
