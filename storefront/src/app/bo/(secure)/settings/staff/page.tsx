"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, Plus } from "lucide-react";
import PageHeader from "@/bo/components/PageHeader";
import { Card } from "@/bo/ui/Card";
import { DataTable, THead, TH, TBody, TR, TD } from "@/bo/ui/Table";
import { Badge } from "@/bo/ui/Badge";
import { Button } from "@/bo/ui/Button";
import { Modal } from "@/bo/ui/Modal";
import { apiGet, apiPost, apiPatch } from "@/bo/lib/api";
import { useMe } from "@/bo/components/me-context";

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
      const { status, data: d } = await apiGet<StaffResponse>("/bo/api/staff/");
      if (status === 200 && d) setData(d);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStaff();
  }, [fetchStaff]);

  if (!me.is_superuser) {
    return (
      <div>
        <PageHeader title="Staff Management" />
        <Card>
          <p className="sec-note" style={{ padding: "8px 0" }}>
            Only superusers can manage staff accounts.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Staff Management"
        subtitle={`${data?.count ?? 0} staff members`}
        right={
          <Button variant="primary" onClick={() => setShowInvite(true)}>
            <Plus strokeWidth={2.1} />
            Invite staff member
          </Button>
        }
      />

      {loading && !data ? (
        <p className="sec-note" style={{ padding: "32px 0", textAlign: "center" }}>Loading…</p>
      ) : data && data.results.length === 0 ? (
        <p className="sec-note" style={{ padding: "32px 0", textAlign: "center" }}>No staff members found.</p>
      ) : data ? (
        <DataTable>
          <THead>
            <TH>Email</TH>
            <TH>Name</TH>
            <TH>Role</TH>
            <TH>Status</TH>
            <TH>Joined</TH>
            <TH>Last login</TH>
            <TH align="right">Actions</TH>
          </THead>
          <TBody>
            {data.results.map((user) => (
              <TR key={user.id} hoverable={false}>
                <TD className="cell-strong">{user.email}</TD>
                <TD>
                  {user.first_name || user.last_name
                    ? `${user.first_name} ${user.last_name}`.trim()
                    : "—"}
                </TD>
                <TD>
                  {user.is_superuser ? (
                    <Badge tone="accent" dot={false}>Superuser</Badge>
                  ) : user.groups.length > 0 ? (
                    user.groups.map((g) => (
                      <Badge key={g} tone="teal" dot={false}>
                        {g}
                      </Badge>
                    ))
                  ) : (
                    <Badge tone="warn" dot={false}>No role</Badge>
                  )}
                </TD>
                <TD>
                  {user.is_active ? (
                    <Badge tone="good">Active</Badge>
                  ) : (
                    <Badge tone="bad">Inactive</Badge>
                  )}
                </TD>
                <TD subtle>{new Date(user.date_joined).toLocaleDateString()}</TD>
                <TD subtle>
                  {user.last_login
                    ? new Date(user.last_login).toLocaleDateString()
                    : "Never"}
                </TD>
                <TD align="right" subtle={!user.is_superuser}>
                  {!user.is_superuser ? (
                    <>
                      <Button variant="ghost" size="sm" onClick={() => setEditUser(user)}>
                        Edit
                      </Button>{" "}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setPromoteUser(user)}
                        style={{ color: "var(--warn)" }}
                      >
                        Promote
                      </Button>
                    </>
                  ) : (
                    "—"
                  )}
                </TD>
              </TR>
            ))}
          </TBody>
        </DataTable>
      ) : null}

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

      <Link href="/bo/settings" className="backlink">
        <ChevronLeft strokeWidth={2} style={{ height: 15, width: 15 }} />
        Back to Settings
      </Link>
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
      const { status, data: resData } = await apiPost<unknown | { detail?: string }>("/bo/api/staff/invite/", {
        email,
        first_name: firstName,
        last_name: lastName,
        group,
        password,
        force_password_change: forcePasswordChange,
      });
      if (status >= 200 && status < 300) {
        onSuccess();
      } else {
        setError((resData as { detail?: string })?.detail ?? `Error ${status}`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Invite staff member"
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="invite-staff-form" variant="primary" disabled={submitting}>
            {submitting ? "Inviting…" : "Invite"}
          </Button>
        </>
      }
    >
      <form id="invite-staff-form" onSubmit={handleSubmit}>
        <div className="dfield">
          <label>Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@hiseaslures.com"
          />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div className="dfield">
            <label>First name</label>
            <input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
          </div>
          <div className="dfield">
            <label>Last name</label>
            <input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} />
          </div>
        </div>
        <div className="dfield">
          <label>Role</label>
          <select value={group} onChange={(e) => setGroup(e.target.value)}>
            {groups.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>
        <div className="dfield">
          <label>Temporary password</label>
          <input
            type="text"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Share securely; used to log in once"
          />
          <span className="form-note">
            They will use this to log in. We recommend requiring a password change on first login (below).
          </span>
        </div>
        <label className="check">
          <input
            type="checkbox"
            id="force_password_change"
            checked={forcePasswordChange}
            onChange={(e) => setForcePasswordChange(e.target.checked)}
          />
          Require password change on first login
        </label>
        {error && <p className="msg-err" style={{ marginTop: 12 }}>{error}</p>}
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

      const { status, data: resData } = await apiPatch<unknown | { detail?: string }>(`/bo/api/staff/${user!.id}/`, body);
      if (status >= 200 && status < 300) {
        onSuccess();
      } else {
        setError((resData as { detail?: string })?.detail ?? `Error ${status}`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={user ? `Edit ${user.email}` : "Edit staff member"}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="edit-staff-form" variant="primary" disabled={submitting}>
            {submitting ? "Saving…" : "Save changes"}
          </Button>
        </>
      }
    >
      <form id="edit-staff-form" onSubmit={handleSubmit}>
        <div className="dfield">
          <label>Role</label>
          <select value={group} onChange={(e) => setGroup(e.target.value)}>
            <option value="">No role</option>
            {groups.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>
        <label className="check">
          <input
            type="checkbox"
            id="is_active"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
          />
          Account active
        </label>
        {error && <p className="msg-err" style={{ marginTop: 12 }}>{error}</p>}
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
      const { status, data: resData } = await apiPatch<unknown | { detail?: string }>(`/bo/api/staff/${user.id}/`, { is_superuser: true });
      if (status >= 200 && status < 300) {
        onSuccess();
      } else {
        setError((resData as { detail?: string })?.detail ?? `Error ${status}`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) return null;

  return (
    <Modal
      isOpen={!!user}
      onClose={onClose}
      title="Promote to superuser"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleConfirm} disabled={submitting}>
            {submitting ? "Promoting…" : "Promote to superuser"}
          </Button>
        </>
      }
    >
      <p style={{ fontSize: 13, color: "var(--text-body)", lineHeight: 1.55 }}>
        Promote <strong>{user.email}</strong> to superuser? They will have full access to the backoffice. This action cannot be undone from this page.
      </p>
      {error && <p className="msg-err" style={{ marginTop: 12 }}>{error}</p>}
    </Modal>
  );
}
