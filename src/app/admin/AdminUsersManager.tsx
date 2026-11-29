"use client";

import { useState, type FormEvent, useEffect } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type AdminUser = {
  id: string;
  email: string;
  name: string;
  role: "admin" | "super_admin";
  is_active: boolean;
  last_login: string | null;
  created_at: string;
};

export default function AdminUsersManager() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [formData, setFormData] = useState({
    email: "",
    name: "",
    role: "admin" as "admin" | "super_admin",
    is_active: true,
    password: "",
  });
  const [formError, setFormError] = useState("");
  const [formBusy, setFormBusy] = useState(false);

  const [supabase, setSupabase] = useState<SupabaseClient | null>(null);

  useEffect(() => {
    const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const normalizedUrl =
      rawUrl && !rawUrl.includes("your-project.supabase.co")
        ? rawUrl.startsWith("http")
          ? rawUrl.replace(/\/+$/, "")
          : `https://${rawUrl.replace(/\/+$/, "")}`
        : undefined;

    const rawKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
    const normalizedKey = rawKey && !rawKey.includes("xxxx") ? rawKey : undefined;

    if (normalizedUrl && normalizedKey) {
      setSupabase(createClient(normalizedUrl, normalizedKey));
    }
  }, []);

  async function fetchUsers() {
    if (!supabase) return;
    setLoading(true);
    try {
      // Get admin users from our table
      const { data, error: dbError } = await supabase
        .from("admin_users")
        .select("*")
        .order("created_at", { ascending: false });

      if (dbError) throw dbError;
      setUsers(data || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load admin users");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (supabase) {
      fetchUsers();
    }
  }, [supabase]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    setFormBusy(true);

    try {
      if (editingUser) {
        // Update existing user
        const { error: dbError } = await supabase!
          .from("admin_users")
          .update({
            name: formData.name,
            role: formData.role,
            is_active: formData.is_active,
          })
          .eq("id", editingUser.id);

        if (dbError) throw dbError;

        // If password provided, update it via Supabase Auth
        if (formData.password) {
          const { error: authError } = await supabase!.auth.updateUser({
            password: formData.password,
          });
          if (authError) throw authError;
        }
      } else {
        // Create new user - first create in Supabase Auth, then in admin_users
        const { data: authData, error: authError } = await supabase!.auth.admin.createUser({
          email: formData.email,
          password: formData.password,
          email_confirm: true,
        });

        if (authError) throw authError;

        const { error: dbError } = await supabase!
          .from("admin_users")
          .insert({
            email: formData.email,
            name: formData.name,
            role: formData.role,
            is_active: formData.is_active,
          });

        if (dbError) {
          // Cleanup auth user if db insert fails
          await supabase!.auth.admin.deleteUser(authData.user.id);
          throw dbError;
        }
      }

      fetchUsers();
      resetForm();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Operation failed");
    } finally {
      setFormBusy(false);
    }
  }

  async function handleDelete(user: AdminUser) {
    if (!confirm(`Delete admin user ${user.email}? This cannot be undone.`)) return;

    try {
      // Delete from admin_users table
      const { error: dbError } = await supabase!
        .from("admin_users")
        .delete()
        .eq("id", user.id);

      if (dbError) throw dbError;

      // Note: We don't delete from Supabase Auth to preserve audit trail
      // The is_active flag handles access control

      fetchUsers();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete user");
    }
  }

  function resetForm() {
    setEditingUser(null);
    setShowForm(false);
    setFormData({ email: "", name: "", role: "admin", is_active: true, password: "" });
    setFormError("");
  }

  function startEdit(user: AdminUser) {
    setEditingUser(user);
    setFormData({
      email: user.email,
      name: user.name,
      role: user.role,
      is_active: user.is_active,
      password: "",
    });
    setShowForm(true);
  }

  function startCreate() {
    setEditingUser(null);
    setFormData({ email: "", name: "", role: "admin", is_active: true, password: "" });
    setShowForm(true);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-gold border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h2 className="text-xl font-bold font-display text-white">Admin User Management</h2>
          <p className="text-sm text-slate-400">Manage authorized admin accounts (max 2).</p>
        </div>
        <button
          onClick={startCreate}
          disabled={users.filter(u => u.is_active).length >= 2 && !editingUser}
          className="btn-gold text-xs sm:text-sm py-2 px-5"
        >
          + Add Admin User
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-500/20 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Admin Users List */}
      <div className="rounded-xl border border-white/10 bg-white/5 p-6 backdrop-blur-md">
        {users.length === 0 ? (
          <p className="text-center text-slate-400 py-8">No admin users configured yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 text-left text-slate-400">
                  <th className="pb-3 font-semibold text-white">Email</th>
                  <th className="pb-3 font-semibold text-white">Name</th>
                  <th className="pb-3 font-semibold text-white">Role</th>
                  <th className="pb-3 font-semibold text-white">Status</th>
                  <th className="pb-3 font-semibold text-white">Last Login</th>
                  <th className="pb-3 font-semibold text-white">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-b border-white/5">
                    <td className="py-3 font-mono text-slate-300">{user.email}</td>
                    <td className="py-3 text-white">{user.name}</td>
                    <td className="py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
                        user.role === "super_admin"
                          ? "bg-purple-500/20 text-purple-300"
                          : "bg-blue-500/20 text-blue-300"
                      }`}>
                        {user.role.replace("_", " ")}
                      </span>
                    </td>
                    <td className="py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
                        user.is_active
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-rose-500/20 text-rose-300"
                      }`}>
                        {user.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="py-3 text-slate-400 font-mono text-xs">
                      {user.last_login ? new Date(user.last_login).toLocaleString() : "Never"}
                    </td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => startEdit(user)}
                          className="text-xs text-gold hover:underline"
                        >
                          Edit
                        </button>
                        {users.filter(u => u.is_active).length > 1 && (
                          <button
                            onClick={() => handleDelete(user)}
                            className="text-xs text-rose-400 hover:text-rose-300"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-md rounded-2xl border border-white/20 bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="font-display text-lg font-bold text-white">
                {editingUser ? "Edit Admin User" : "Add Admin User"}
              </h3>
              <button onClick={resetForm} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {formError && (
                <div className="rounded-lg bg-red-500/20 px-4 py-3 text-sm text-red-300">
                  {formError}
                </div>
              )}

              {!editingUser && (
                <div>
                  <label className="text-xs font-semibold text-slate-300">Email Address</label>
                  <input
                    type="email"
                    required
                    className="input mt-1 w-full bg-slate-950 border-white/20 text-white"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="admin@globalrsd.org"
                  />
                  <p className="mt-1 text-xs text-slate-500">Must be one of the two authorized admin emails</p>
                </div>
              )}

              {editingUser && (
                <div>
                  <label className="text-xs font-semibold text-slate-300">Email Address</label>
                  <input
                    type="email"
                    disabled
                    className="input mt-1 w-full bg-slate-950 border-white/10 text-slate-400"
                    value={formData.email}
                  />
                </div>
              )}

              <div>
                <label className="text-xs font-semibold text-slate-300">Full Name</label>
                <input
                  type="text"
                  required
                  className="input mt-1 w-full bg-slate-950 border-white/20 text-white"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="John Doe"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300">Role</label>
                <select
                  className="input mt-1 w-full bg-slate-950 border-white/20 text-white"
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value as "admin" | "super_admin" })}
                >
                  <option value="admin">Admin</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300">Status</label>
                <select
                  className="input mt-1 w-full bg-slate-950 border-white/20 text-white"
                  value={String(formData.is_active)}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.value === "true" })}
                >
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300">
                  {editingUser ? "New Password (leave blank to keep current)" : "Password"}
                </label>
                <input
                  type="password"
                  required={!editingUser}
                  minLength={8}
                  className="input mt-1 w-full bg-slate-950 border-white/20 text-white"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder={editingUser ? "Enter new password (min 8 chars)" : "Enter password (min 8 chars)"}
                />
              </div>

              <div className="mt-6 flex justify-end gap-3 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-md border border-white/20 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formBusy}
                  className="btn-gold text-xs py-2 px-5"
                >
                  {formBusy ? "Saving..." : (editingUser ? "Update User" : "Create User")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}