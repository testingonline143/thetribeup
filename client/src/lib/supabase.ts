export const supabase = {
  auth: {
    getSession: async () => ({ data: { session: null }, error: null }),
    onAuthStateChange: (_event: any, _session: any) => ({ data: { subscription: { unsubscribe: () => {} } } }),
    signOut: async () => ({ error: null }),
    signInWithPassword: async () => ({ error: new Error("Use /api/auth/login instead") }),
    signUp: async () => ({ error: new Error("Use /api/auth/register instead") }),
    resetPasswordForEmail: async () => ({ error: null }),
    updateUser: async () => ({ error: new Error("Use /api/auth/reset-password instead") }),
  },
  storage: {
    from: (_bucket: string) => ({
      upload: async () => ({ data: null, error: new Error("Use /api/upload instead") }),
      getPublicUrl: (_path: string) => ({ data: { publicUrl: "" } }),
    }),
  },
} as any;
