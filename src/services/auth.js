
// ============================================
// Authentication Configuration
// ============================================

const USER_KEY = "hireflow_user";
const AUTH_KEY = "hireflow_is_authenticated";
const REMEMBER_KEY = "hireflow_remember_me";
const ACCOUNTS_KEY = "hireflow_accounts";

export const AUTH_CHANGE_EVENT = "hireflow-auth-change";

const PASSWORD_HASH_ITERATIONS = 100000;
const PASSWORD_HASH_LENGTH = 256;


// ============================================
// Storage Management
// ============================================

// Safely accesses browser local storage.
const getLocalStorage = () => {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
};


// Safely accesses browser session storage.
const getSessionStorage = () => {
  try {
    return globalThis.sessionStorage || null;
  } catch {
    return null;
  }
};


// Selects storage based on the Remember Me preference.
const getStorage = (rememberMe = true) => {
  if (rememberMe) {
    return getLocalStorage();
  }

  return getSessionStorage() || getLocalStorage();
};


// Returns available storages without duplicates.
const getAvailableStorages = () => {
  return [
    ...new Set([
      getLocalStorage(),
      getSessionStorage(),
    ].filter(Boolean)),
  ];
};


// ============================================
// Data Helpers
// ============================================

// Normalizes email addresses for consistent comparison.
const normalizeEmail = (email) => {
  return String(email || "").trim().toLowerCase();
};


// Generates a unique random salt for password hashing.
const generatePasswordSalt = () => {
  const crypto = globalThis.crypto;

  if (!crypto?.getRandomValues) {
    throw new Error(
      "Secure password registration is not supported in this browser.",
    );
  }

  if (typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  const randomBytes = crypto.getRandomValues(new Uint8Array(16));

  return Array.from(randomBytes, (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
};


// Notifies the application when authentication changes.
const notifyAuthChange = () => {
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
};


// ============================================
// Account Storage
// ============================================

// Reads registered demo accounts from local storage.
const getAccounts = () => {
  try {
    const accounts = JSON.parse(
      getLocalStorage()?.getItem(ACCOUNTS_KEY) || "[]",
    );

    return Array.isArray(accounts) ? accounts : [];
  } catch {
    return [];
  }
};


// Saves registered accounts to local storage.
const saveAccounts = (accounts) => {
  const storage = getLocalStorage();

  if (!storage) {
    throw new Error(
      "This browser can’t save your demo account right now. Check your privacy settings and try again.",
    );
  }

  try {
    storage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    throw new Error(
      "This browser can’t save your demo account right now. Check your privacy settings and try again.",
    );
  }
};


// ============================================
// Password Security
// ============================================

// Creates a PBKDF2 password hash using a unique salt.
const hashPassword = async (password, salt) => {
  const crypto = globalThis.crypto;

  if (!crypto?.subtle || typeof TextEncoder === "undefined") {
    throw new Error(
      "Password sign-in isn’t supported in this browser. Please try a recent browser.",
    );
  }

  const encoder = new TextEncoder();

  const passwordKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );

  const passwordHash = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: encoder.encode(salt),
      iterations: PASSWORD_HASH_ITERATIONS,
      hash: "SHA-256",
    },
    passwordKey,
    PASSWORD_HASH_LENGTH,
  );

  return Array.from(new Uint8Array(passwordHash), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
};


// ============================================
// Session Management
// ============================================

// Creates a local demo session for the selected user.
const startLocalSession = (user, rememberMe = false) => {
  const selectedStorage = getStorage(rememberMe);
  const availableStorages = getAvailableStorages();

  if (!selectedStorage) {
    throw new Error(
      "This browser can’t save your demo account right now. Check your privacy settings and try again.",
    );
  }

  try {
    // Remove any previous session before starting a new one.
    availableStorages.forEach((storage) => {
      storage.removeItem(USER_KEY);
      storage.removeItem(AUTH_KEY);
      storage.removeItem(REMEMBER_KEY);
    });

    selectedStorage.setItem(USER_KEY, JSON.stringify(user));
    selectedStorage.setItem(AUTH_KEY, "true");

    if (rememberMe) {
      selectedStorage.setItem(REMEMBER_KEY, "true");
    }

    notifyAuthChange();
  } catch {
    throw new Error(
      "This browser can’t save your demo account right now. Check your privacy settings and try again.",
    );
  }
};


// Returns the currently authenticated user.
export const getCurrentUser = () => {
  for (const storage of getAvailableStorages()) {
    try {
      if (storage.getItem(AUTH_KEY) !== "true") {
        continue;
      }

      const user = JSON.parse(
        storage.getItem(USER_KEY) || "null",
      );

      if (user) {
        return user;
      }
    } catch {
      // Continue checking other available storages.
    }
  }

  return null;
};


// Checks whether a user currently has an active session.
export const isAuthenticated = () => {
  return Boolean(getCurrentUser());
};


// ============================================
// Account Registration
// ============================================

// Creates a new local demo account.
export const registerLocalAccount = async (user, password) => {
  const storage = getLocalStorage();
  const email = normalizeEmail(user?.email);

  if (!storage) {
    throw new Error(
      "This browser can’t save your demo account right now. Check your privacy settings and try again.",
    );
  }

  if (!email || !password) {
    throw new Error("Email and password are required.");
  }

  const accounts = getAccounts();

  // Prevent duplicate accounts with the same email.
  const accountExists = accounts.some(
    (account) => normalizeEmail(account.email) === email,
  );

  if (accountExists) {
    throw new Error(
      "An account with this email already exists. Please sign in.",
    );
  }

  const account = {
    name: String(user?.name || "HireFlow user").trim(),
    email,
    role: user?.role === "employer" ? "employer" : "job-seeker",
    passwordSalt: generatePasswordSalt(),
  };

  account.passwordHash = await hashPassword(
    password,
    account.passwordSalt,
  );

  saveAccounts([...accounts, account]);

  // Never include password credentials in the active session.
  startLocalSession(
    {
      name: account.name,
      email: account.email,
      role: account.role,
    },
  );
};


// ============================================
// Account Sign In
// ============================================

// Authenticates a registered local demo account.
export const signInLocalAccount = async (
  email,
  password,
  rememberMe = false,
) => {
  const normalizedEmail = normalizeEmail(email);

  const account = getAccounts().find(
    (item) => normalizeEmail(item.email) === normalizedEmail,
  );

  if (
    !account ||
    !password ||
    account.passwordHash !==
      (await hashPassword(password, account.passwordSalt))
  ) {
    throw new Error("Invalid email or password.");
  }

  startLocalSession(
    {
      name: account.name,
      email: account.email,
      role: account.role,
    },
    rememberMe,
  );
};


// ============================================
// Password Reset
// ============================================

// Updates the password of an existing local account.
export const resetLocalPassword = async (email, password) => {
  const normalizedEmail = normalizeEmail(email);
  const accounts = getAccounts();

  if (!normalizedEmail || !password) {
    throw new Error("Email and password are required.");
  }

  const accountIndex = accounts.findIndex(
    (account) => normalizeEmail(account.email) === normalizedEmail,
  );

  if (accountIndex === -1) {
    throw new Error("No account was found with this email address.");
  }

  const updatedAccount = {
    ...accounts[accountIndex],
    passwordSalt: generatePasswordSalt(),
  };

  updatedAccount.passwordHash = await hashPassword(
    password,
    updatedAccount.passwordSalt,
  );

  accounts[accountIndex] = updatedAccount;

  saveAccounts(accounts);
};


// ============================================
// Role Management
// ============================================

// Checks whether the authenticated user has an allowed role.
export const hasRole = (allowedRoles = []) => {
  const roles = Array.isArray(allowedRoles)
    ? allowedRoles
    : [allowedRoles];

  return (
    isAuthenticated() &&
    roles.includes(getCurrentUser()?.role)
  );
};


// ============================================
// Session Logout
// ============================================

// Ends the current local demo session.
export const endDemoSession = () => {
  try {
    getAvailableStorages().forEach((storage) => {
      storage.removeItem(USER_KEY);
      storage.removeItem(AUTH_KEY);
      storage.removeItem(REMEMBER_KEY);
    });
  } catch {
    // The UI should still exit the demo session if storage is blocked.
  } finally {
    notifyAuthChange();
  }
};
