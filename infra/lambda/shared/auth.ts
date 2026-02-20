export function getUserId(event: any): string | null {
  return (
    event.requestContext?.authorizer?.claims?.sub ||
    event.requestContext?.authorizer?.sub ||
    null
  );
}
