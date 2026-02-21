"use client";

import { useCallback, useEffect, useState } from "react";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent } from "@/components/ui/Card";
import { DataTable, THead, TH, TBody, TR, TD } from "@/components/ui/Table";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { djangoBaseUrl, getCsrfToken } from "@/lib/django";
import { useMe } from "@/components/bo/me-context";

type StaffUser = {
  id: number;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  is_active: boolean;
  is_superuser: boolean;
  groups: string[];
  date_joined: string;
  last_login: string | null;
};

type StaffResponse = {
  results: StaffUser[];
  count: number;
  available_groups: string[];
};

export default function StaffManagementPage() {
  const me = useMe();
  const [data, setData] = useState<StaffResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [editUser, setEditUser] = useState<StaffUser | null>(null);
  const [promoteUser, setPromoteUser] = useState<StaffUser | null>(null);

  const fetchStaff = useCallback(async () => {
    setLoading(true);
    try {
      const url = `${djangoBaseUrl()}/bo/api/staff/`;
      const res = await fetch(url, { credentials: "include", headers: { Accept: "application/json" } });
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStaff();
  }, [fetchStaff]);

  if (!me.is_superuser) {
    return (
      <div className="space-y-6">
        <PageHeader title="Staff Management" />
        <Card>
          <CardContent>
            <div className="p-5 text-sm text-gray-600">Only superusers can manage staff accounts.</div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Management"
        subtitle={`${data?.count ?? 0} staff members`}
        right={
          <Button variant="primary" onClick={() => setShowInvite(true)}>
            Invite staff member
          </Button>
        }
      />

      <Card>
        <CardContent className="p-0">
          {loading && !data ? (
            <div className="p-8 text-center text-sm text-gray-500">Loading...</div>
          ) : data && data.results.length === 0 ? (
            <div className="p-8 text-center text-sm text-gray-500">No staff members found.</div>
          ) : data ? (
            <DataTable>
              <THead density="compact">
                <TH density="compact">Email</TH>
                <TH density="compact">Name</TH>
                <TH density="compact">Role</TH>
                <TH density="compact">Status</TH>
                <TH density="compact">Joined</TH>
                <TH density="compact">Last login</TH>
                <TH density="compact" align="right">Actions</TH>
              </THead>
              <TBody>
                {data.results.map((user) => (
                  <TR key={user.id} hoverable={false}>
                    <TD density="compact">{user.email}</TD>
                    <TD density="compact">
                      {user.first_name || user.last_name
                        ? `${user.first_name} ${user.last_name}`.trim()
                        : "—"}
                    </TD>
                    <TD density="compact">
                      {user.is_superuser ? (
                        <Badge tone="accent">Superuser</Badge>
                      ) : user.groups.length > 0 ? (
                        user.groups.map((g) => (
                          <Badge key={g} tone="teal" className="mr-1">{g}</Badge>
                        ))
                      ) : (
                        <Badge tone="warn">No role</Badge>
                      )}
                    </TD>
                    <TD density="compact">
                      {user.is_active ? (
                        <Badge tone="good">Active</Badge>
                      ) : (
                        <Badge tone="bad">Inactive</Badge>
                      )}
                    </TD>
                    <TD density="compact" subtle>
                      {new Date(user.date_joined).toLocaleDateString()}
                    </TD>
                    <TD density="compact" subtle>
                      {user.last_login
                        ? new Date(user.last_login).toLocaleDateString()
                        : "Never"}
                    </TD>
                    <TD density="compact" align="right">
                      {!user.is_superuser && (
                        <span className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditUser(user)}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setPromoteUser(user)}
                            className="text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                          >
                            Promote to superuser
                          </Button>
                        </span>
                      )}
                    </TD>
                  </TR>
                ))}
              </TBody>
            </DataTable>
          ) : null}
        </CardContent>
      </Card>

      {data && (
        <InviteModal
          isOpen={showInvite}
          groups={data.available_groups}
          onClose={() => setShowInvite(false)}
          onSuccess={() => {
            setShowInvite(false);
            fetchStaff();
          }}
        />
      )}

      {data && (
        <EditRoleModal
          isOpen={!!editUser}
          user={editUser}
          groups={data.available_groups}
          onClose={() => setEditUser(null)}
          onSuccess={() => {
            setEditUser(null);
            fetchStaff();
          }}
        />
      )}

      {data && (
        <PromoteSuperuserModal
          user={promoteUser}
          onClose={() => setPromoteUser(null)}
          onSuccess={() => {
            setPromoteUser(null);
            fetchStaff();
          }}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Invite Modal                                                        */
/* ------------------------------------------------------------------ */

function InviteModal({
  isOpen,
  groups,
  onClose,
  onSuccess,
}: {
  isOpen: boolean;
  groups: string[];
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [group, setGroup] = useState(groups[0] ?? "");
  const [password, setPassword] = useState("");
  const [forcePasswordChange, setForcePasswordChange] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch(`${djangoBaseUrl()}/bo/api/staff/invite/`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": getCsrfToken() ?? "",
        },
        body: JSON.stringify({
          email,
          first_name: firstName,
          last_name: lastName,
          group,
          password,
          force_password_change: forcePasswordChange,
        }),
      });
      if (res.ok) {
        onSuccess();
      } else {
        const data = await res.json().catch(() => null);
        setError(data?.detail ?? `Error ${res.status}`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Invite staff member">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">First name</label>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Last name</label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
          <select
            value={group}
            onChange={(e) => setGroup(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          >
            {groups.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Temporary password</label>
          <input
            type="text"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            placeholder="Share this securely; they will use it to log in once"
          />
          <p className="mt-1 text-xs text-gray-500">
            They will use this to log in. We recommend requiring a password change on first login (below).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="force_password_change"
            checked={forcePasswordChange}
            onChange={(e) => setForcePasswordChange(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <label htmlFor="force_password_change" className="text-sm text-gray-700">
            Require password change on first login
          </label>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting ? "Inviting..." : "Invite"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Edit Role Modal                                                     */
/* ------------------------------------------------------------------ */

function EditRoleModal({
  isOpen,
  user,
  groups,
  onClose,
  onSuccess,
}: {
  isOpen: boolean;
  user: StaffUser | null;
  groups: string[];
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [group, setGroup] = useState(user?.groups[0] ?? "");
  const [isActive, setIsActive] = useState(user?.is_active ?? true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setGroup(user.groups[0] ?? "");
      setIsActive(user.is_active);
      setError("");
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError("");
    setSubmitting(true);
    try {
      const body: Record<string, unknown> = {};
      if (group !== (user.groups[0] ?? "")) body.group = group;
      if (isActive !== user.is_active) body.is_active = isActive;

      if (Object.keys(body).length === 0) {
        setError("No changes to save");
        setSubmitting(false);
        return;
      }

      const res = await fetch(`${djangoBaseUrl()}/bo/api/staff/${user!.id}/`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": getCsrfToken() ?? "",
        },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        onSuccess();
      } else {
        const data = await res.json().catch(() => null);
        setError(data?.detail ?? `Error ${res.status}`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={user ? `Edit ${user.email}` : "Edit staff member"}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
          <select
            value={group}
            onChange={(e) => setGroup(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">No role</option>
            {groups.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="is_active"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <label htmlFor="is_active" className="text-sm text-gray-700">Account active</label>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Promote to superuser confirmation                                  */
/* ------------------------------------------------------------------ */

function PromoteSuperuserModal({
  user,
  onClose,
  onSuccess,
}: {
  user: StaffUser | null;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleConfirm = async () => {
    if (!user) return;
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch(`${djangoBaseUrl()}/bo/api/staff/${user.id}/`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": getCsrfToken() ?? "",
        },
        body: JSON.stringify({ is_superuser: true }),
      });
      if (res.ok) {
        onSuccess();
      } else {
        const data = await res.json().catch(() => null);
        setError(data?.detail ?? `Error ${res.status}`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) return null;

  return (
    <Modal isOpen={!!user} onClose={onClose} title="Promote to superuser">
      <div className="space-y-4">
        <p className="text-sm text-gray-600">
          Promote <strong>{user.email}</strong> to superuser? They will have full access to the backoffice and Django admin. This action cannot be undone from this page.
        </p>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleConfirm} disabled={submitting}>
            {submitting ? "Promoting…" : "Promote to superuser"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
