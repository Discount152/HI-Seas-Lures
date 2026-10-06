"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import PageHeader from "@/bo/components/PageHeader";
import { Card } from "@/bo/ui/Card";
import { Button } from "@/bo/ui/Button";
import { useMe } from "@/bo/components/me-context";
import { logoutUrl } from "@/bo/lib/urls";
import StatusPill from "@/bo/ui/StatusPill";

export default function BoProfilePage() {
  const me = useMe();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setName(me.name?.trim() || "");
    setEmail(me.email?.trim() || "");
  }, [me.name, me.email]);

  function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  const displayName = name || email || "Staff";
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");

  const roleLabel = me.role || (me.is_superuser ? "Store Admin" : "Staff");

  return (
    <>
      <PageHeader title="My profile" subtitle="Manage your account, security, and preferences · sample data" />

      <div className="id-card">
        <div className="id-band">
          <div className="id-actions">
            <a className="btn-onband" href={logoutUrl()}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" strokeLinecap="round" strokeLinejoin="round" />
                <path d="m16 17 5-5-5-5M21 12H9" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Log out
            </a>
          </div>
        </div>
        <div className="id-head">
          <div className="avatar-xl">{initials || "S"}</div>
          <div className="id-name">
            <h2>{displayName}</h2>
            <div className="sub">
              {email}
              <StatusPill tone="accent">{roleLabel}</StatusPill>
              <StatusPill tone="success">Active</StatusPill>
            </div>
          </div>
        </div>
      </div>

      <div className="acct-2col">
        <div>
          <section className="card" style={{ marginBottom: 16 }}>
            <div className="card-head">
              <div className="card-title">Profile details</div>
            </div>
            <form onSubmit={handleSave}>
              <div className="dfield">
                <label>Full name</label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="dfield">
                <label>Email</label>
                <input type="email" value={email} readOnly />
              </div>
              <div className="dfield">
                <label>Phone</label>
                <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 808 555 0142" />
              </div>
              {saved ? <p className="msg-ok" style={{ marginBottom: 12 }}>Changes saved locally (API wiring pending).</p> : null}
              <Button type="submit" variant="primary">
                Save changes
              </Button>
            </form>
          </section>

          <section className="card">
            <div className="card-head">
              <div className="card-title">Preferences</div>
            </div>
            <div className="drow">
              <span className="k">Display currency</span>
              <span className="v">
                <span className="seg">
                  <button type="button" className="on">
                    USD
                  </button>
                  <button type="button">EUR</button>
                </span>
              </span>
            </div>
            <div className="drow">
              <span className="k">Default date range</span>
              <span className="v">
                <span className="field" style={{ minWidth: 120 }}>
                  <select defaultValue="30d">
                    <option value="7d">7 days</option>
                    <option value="30d">30 days</option>
                    <option value="90d">90 days</option>
                  </select>
                </span>
              </span>
            </div>
            <div className="drow">
              <span className="k">Email notifications</span>
              <span className="v">
                <label className="tgl">
                  <input type="checkbox" defaultChecked />
                  <span className="track" />
                  <span className="knob" />
                </label>
              </span>
            </div>
          </section>
        </div>

        <div>
          <section className="card" style={{ marginBottom: 16 }}>
            <div className="card-head">
              <div className="card-title">Change password</div>
            </div>
            <Link href="/bo/change-password" className="btn btn-primary">
              Update password
            </Link>
          </section>

          <section className="card">
            <div className="card-head">
              <div className="card-title">Role &amp; permissions</div>
              <Link href="/bo/settings/roles" className="link-mono">
                Roles reference →
              </Link>
            </div>
            <div className="drow">
              <span className="k">Your role</span>
              <span className="v">
                <StatusPill tone="accent">{roleLabel}</StatusPill>
              </span>
            </div>
            {me.permissions?.length ? (
              <div className="perm-list" style={{ marginTop: 10 }}>
                {me.permissions.slice(0, 8).map((p) => (
                  <span key={p} className="p">
                    {p}
                  </span>
                ))}
              </div>
            ) : null}
          </section>
        </div>
      </div>

      <div className="footnote">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <circle cx="12" cy="12" r="10" />
          <path d="M12 16v-4M12 8h.01" strokeLinecap="round" />
        </svg>
        Reached from the topbar user menu → My profile
      </div>
    </>
  );
}
