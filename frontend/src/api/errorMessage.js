export function errorMessage(error) {
  if (!error.response) return "Cannot reach the server.";
  const { status, data } = error.response;
  if (status === 401)
    return "The admin key was rejected. Check ADMIN_API_KEY in .env.";
  if (typeof data?.detail === "string") return data.detail;
  if (status === 422) return "The message is empty or too long.";
  return `Request failed (${status}). Is the backend running?`;
}
