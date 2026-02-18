export async function signIn(email: string, password: string) {
  const response = await fetch("/api/auth/sign-in", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Sign in failed");
  }

  return response.json();
}

export async function logout() {
  const response = await fetch("/api/auth/logout", {
    method: "POST",
  });

  if (!response.ok) {
    throw new Error("Logout failed");
  }

  return response.json();
}

export async function getSession() {
  const response = await fetch("/api/auth/session");

  if (!response.ok) {
    return null;
  }

  const data = await response.json();
  return data.session;
}

export const authClient = {
  signIn,
  logout,
  getSession,
};

export default authClient;
