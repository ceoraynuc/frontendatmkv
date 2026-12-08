"use client";

import { useState, type FormEvent } from "react";
import { Ban, CheckCircle2, Search, UserMinus, UserPlus, Users } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Modal,
  PageHeader,
  Pagination,
  Select,
  Spinner,
  useToast,
} from "@/components/ui";
import { adminApi } from "@/lib/api/endpoints";
import type { AdminUser, Role } from "@/lib/api/types";
import { useAuth } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { useApi } from "@/lib/useApi";

const ROLES: Role[] = ["student", "volunteer", "admin"];
const roleLabel: Record<Role, string> = { student: "Student", volunteer: "Volunteer", admin: "Admin" };

function CreateUserModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: () => void }) {
  const toast = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("volunteer");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return setError("Name and email are required");
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      return setError("Password needs at least 8 characters with a letter and a number");
    }
    setError(null);
    setSaving(true);
    const res = await adminApi.createUser({ name: name.trim(), email: email.trim(), password, role });
    setSaving(false);
    if (!res.success) return setError(res.error);
    toast(`${roleLabel[role]} account created`);
    setName("");
    setEmail("");
    setPassword("");
    onCreated();
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title="Create user">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {error && <Alert>{error}</Alert>}
        <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
        <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input
          label="Temporary password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          hint="Share it privately and ask them to change it after signing in."
        />
        <Select label="Role" value={role} onChange={(e) => setRole(e.target.value as Role)}>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {roleLabel[r]}
            </option>
          ))}
        </Select>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Create
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function AssignStudentsModal({
  volunteer,
  onClose,
  onDone,
}: {
  volunteer: AdminUser | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const students = useApi(
    () =>
      volunteer
        ? adminApi.users({ role: "student", q: query || undefined, limit: 50 })
        : Promise.resolve({ success: true as const, data: null }),
    [volunteer?.id, query],
  );

  const toggle = (id: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  async function save() {
    if (!volunteer || selected.size === 0) return;
    setSaving(true);
    const res = await adminApi.assignStudents(volunteer.id, [...selected]);
    setSaving(false);
    if (!res.success) {
      toast(res.error, "error");
      return;
    }
    toast(`${res.data.assigned} student(s) assigned to ${volunteer.name}`);
    setSelected(new Set());
    onDone();
    onClose();
  }

  return (
    <Modal
      open={!!volunteer}
      onClose={onClose}
      title={volunteer ? `Assign students to ${volunteer.name}` : "Assign students"}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} disabled={selected.size === 0} onClick={save}>
            Assign {selected.size > 0 ? `(${selected.size})` : ""}
          </Button>
        </>
      }
    >
      <form
        role="search"
        className="mb-4 flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setQuery(search.trim());
        }}
      >
        <div className="flex-1">
          <Input label="Search students" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or email" />
        </div>
        <Button type="submit" variant="secondary" aria-label="Search students" icon={<Search className="h-4 w-4" aria-hidden="true" />} />
      </form>
      {students.loading ? (
        <Spinner label="Loading students" />
      ) : students.error ? (
        <Alert>{students.error}</Alert>
      ) : !students.data || students.data.items.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">No students found.</p>
      ) : (
        <ul className="max-h-80 divide-y divide-gray-200 overflow-y-auto dark:divide-white/[0.08]">
          {students.data.items.map((s) => (
            <li key={s.id}>
              <label className="flex cursor-pointer items-center gap-3 py-2">
                <input
                  type="checkbox"
                  checked={selected.has(s.id)}
                  onChange={() => toggle(s.id)}
                  className="h-4 w-4 accent-primary-700 dark:accent-primary-350"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-gray-800 dark:text-gray-100">{s.name}</span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {s.email}
                    {s.assignedVolunteerName ? ` · currently with ${s.assignedVolunteerName}` : " · unassigned"}
                  </span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

export default function AdminUsersPage() {
  const toast = useToast();
  const { user: me } = useAuth();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<Role | "">("");
  const [status, setStatus] = useState<"" | "active" | "blocked">("");
  const [page, setPage] = useState(1);
  const list = useApi(
    () => adminApi.users({ page, limit: 20, q: query || undefined, role: role || undefined, status: status || undefined }),
    [page, query, role, status],
  );

  const [createOpen, setCreateOpen] = useState(false);
  const [assignFor, setAssignFor] = useState<AdminUser | null>(null);
  const [confirm, setConfirm] = useState<{ user: AdminUser; action: "block" | "unblock" | "unassign" } | null>(null);
  const [busy, setBusy] = useState(false);

  async function changeRole(u: AdminUser, next: Role) {
    if (next === u.role) return;
    const res = await adminApi.updateUser(u.id, { role: next });
    if (!res.success) {
      toast(res.error, "error");
      return;
    }
    toast(`${u.name} is now a ${roleLabel[next].toLowerCase()}`);
    list.reload();
  }

  async function runConfirm() {
    if (!confirm) return;
    setBusy(true);
    const { user: u, action } = confirm;
    const res =
      action === "unassign"
        ? await adminApi.unassignStudent(u.id)
        : await adminApi.updateUser(u.id, { status: action === "block" ? "blocked" : "active" });
    setBusy(false);
    if (!res.success) {
      toast(res.error, "error");
      return;
    }
    toast(action === "block" ? `${u.name} blocked` : action === "unblock" ? `${u.name} unblocked` : `${u.name} unassigned`);
    setConfirm(null);
    list.reload();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users"
        description="Manage roles, block accounts and assign students to volunteers."
        action={
          <Button onClick={() => setCreateOpen(true)} icon={<UserPlus className="h-4 w-4" aria-hidden="true" />}>
            Create user
          </Button>
        }
      />

      <form
        role="search"
        className="grid gap-3 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setQuery(search.trim());
          setPage(1);
        }}
      >
        <Input label="Search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or email" />
        <Select
          label="Role"
          value={role}
          onChange={(e) => {
            setRole(e.target.value as Role | "");
            setPage(1);
          }}
        >
          <option value="">All roles</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {roleLabel[r]}
            </option>
          ))}
        </Select>
        <Select
          label="Status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as "" | "active" | "blocked");
            setPage(1);
          }}
        >
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="blocked">Blocked</option>
        </Select>
        <Button type="submit" variant="secondary" icon={<Search className="h-4 w-4" aria-hidden="true" />}>
          Search
        </Button>
      </form>

      {list.loading ? (
        <LoadingState rows={4} label="Loading users" />
      ) : list.error || !list.data ? (
        <ErrorState message={list.error ?? "Could not load users"} onRetry={list.reload} />
      ) : list.data.items.length === 0 ? (
        <EmptyState title="No users found" icon={<Users className="h-6 w-6" aria-hidden="true" />} />
      ) : (
        <Card className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-gray-200 text-gray-500 dark:border-white/[0.08] dark:text-gray-400">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">User</th>
                  <th scope="col" className="px-5 py-3 font-medium">Role</th>
                  <th scope="col" className="px-5 py-3 font-medium">Status</th>
                  <th scope="col" className="px-5 py-3 font-medium">Volunteer</th>
                  <th scope="col" className="px-5 py-3 font-medium">Joined</th>
                  <th scope="col" className="px-5 py-3 font-medium"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-white/[0.08]">
                {list.data.items.map((u) => {
                  const isMe = me?.id === u.id;
                  return (
                    <tr key={u.id}>
                      <td className="px-5 py-3">
                        <p className="font-medium text-gray-800 dark:text-gray-100">
                          {u.name} {isMe && <span className="text-xs text-gray-500 dark:text-gray-400">(you)</span>}
                        </p>
                        <p className="text-gray-500 dark:text-gray-400">{u.email}</p>
                      </td>
                      <td className="px-5 py-3">
                        <select
                          value={u.role}
                          disabled={isMe}
                          onChange={(e) => changeRole(u, e.target.value as Role)}
                          aria-label={`Role of ${u.name}`}
                          className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-sm text-gray-800 focus:border-primary-600 focus:outline-none disabled:opacity-60 dark:border-white/[0.12] dark:bg-[#0d1117] dark:text-gray-100"
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {roleLabel[r]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-3">
                        {u.status === "active" ? <Badge>Active</Badge> : <Badge tone="red">Blocked</Badge>}
                      </td>
                      <td className="px-5 py-3 text-gray-700 dark:text-gray-300">
                        {u.role === "student" ? (u.assignedVolunteerName ?? <span className="text-gray-400">None</span>) : "—"}
                      </td>
                      <td className="px-5 py-3 text-gray-500 dark:text-gray-400">{formatDate(u.joinedAt)}</td>
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-1">
                          {u.role === "volunteer" && (
                            <Button variant="ghost" size="sm" onClick={() => setAssignFor(u)} aria-label={`Assign students to ${u.name}`}>
                              Assign students
                            </Button>
                          )}
                          {u.role === "student" && u.assignedVolunteer && (
                            <button
                              type="button"
                              onClick={() => setConfirm({ user: u, action: "unassign" })}
                              aria-label={`Unassign ${u.name} from their volunteer`}
                              className="rounded-lg p-2 text-gray-500 hover:bg-primary-50 hover:text-primary-700 dark:text-gray-400 dark:hover:bg-white/[0.05]"
                            >
                              <UserMinus className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                          {!isMe &&
                            (u.status === "active" ? (
                              <button
                                type="button"
                                onClick={() => setConfirm({ user: u, action: "block" })}
                                aria-label={`Block ${u.name}`}
                                className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600 dark:text-gray-400 dark:hover:bg-red-900/20"
                              >
                                <Ban className="h-4 w-4" aria-hidden="true" />
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirm({ user: u, action: "unblock" })}
                                aria-label={`Unblock ${u.name}`}
                                className="rounded-lg p-2 text-gray-500 hover:bg-primary-50 hover:text-primary-700 dark:text-gray-400 dark:hover:bg-white/[0.05]"
                              >
                                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-5 pb-4">
            <Pagination page={list.data.page} totalPages={list.data.totalPages} onChange={setPage} />
          </div>
        </Card>
      )}

      <CreateUserModal open={createOpen} onClose={() => setCreateOpen(false)} onCreated={list.reload} />
      <AssignStudentsModal volunteer={assignFor} onClose={() => setAssignFor(null)} onDone={list.reload} />

      <Modal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={
          confirm?.action === "block" ? "Block this user?" : confirm?.action === "unblock" ? "Unblock this user?" : "Unassign this student?"
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
            <Button variant={confirm?.action === "block" ? "danger" : "primary"} loading={busy} onClick={runConfirm}>
              {confirm?.action === "block" ? "Block" : confirm?.action === "unblock" ? "Unblock" : "Unassign"}
            </Button>
          </>
        }
      >
        <p className="text-gray-600 dark:text-gray-300">
          {confirm?.action === "block"
            ? `${confirm.user.name} will be signed out and cannot sign in until unblocked.`
            : confirm?.action === "unblock"
              ? `${confirm?.user.name} will be able to sign in again.`
              : `${confirm?.user.name} will no longer be assigned to ${confirm?.user.assignedVolunteerName ?? "their volunteer"}.`}
        </p>
      </Modal>
    </div>
  );
}
