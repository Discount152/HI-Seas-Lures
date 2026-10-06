"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/bo/ui/Button";
import { TBody, THead, TD, TH, TR } from "@/bo/ui/Table";
import { Modal } from "@/bo/ui/Modal";
import {
  getPayrollEmployees,
  createPayrollEmployee,
  getPayrollPayments,
  createPayrollPayment,
  type PayrollEmployeeItem,
  type PayrollPaymentItem,
} from "@/bo/lib/metrics";
import { useCurrency } from "@/bo/contexts/CurrencyContext";
import { usePermissions } from "@/bo/hooks/usePermissions";
import { useFinanceHeaderActions } from "@/bo/finance-header-actions";

export default function FinancePayrollPage() {
  const { formatCents } = useCurrency();
  const { can } = usePermissions();
  const canManage = can("bo.manage_payroll");
  const [employees, setEmployees] = useState<PayrollEmployeeItem[]>([]);
  const [payments, setPayments] = useState<PayrollPaymentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [employeeFilter, setEmployeeFilter] = useState<number | "">("");
  const [modalEmployee, setModalEmployee] = useState(false);
  const [modalPayment, setModalPayment] = useState(false);
  const [formEmployee, setFormEmployee] = useState({ name: "", identifier: "" });
  const [formPayment, setFormPayment] = useState({ employee_id: 0, payment_date: "", gross_amount_cents: "", note: "" });
  const [saving, setSaving] = useState(false);

  const fetchEmployees = useCallback(async () => {
    const { status, data } = await getPayrollEmployees();
    if (status === 200 && data) setEmployees(data.results);
    else setEmployees([]);
  }, []);

  const fetchPayments = useCallback(async () => {
    const { status, data } = await getPayrollPayments(
      employeeFilter !== "" ? { employee_id: employeeFilter } : undefined
    );
    if (status === 200 && data) setPayments(data.results);
    else setPayments([]);
  }, [employeeFilter]);

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchEmployees(), fetchPayments()]).finally(() => setLoading(false));
  }, [fetchEmployees, fetchPayments]);

  const headerActions = useMemo(
    () =>
      canManage ? (
        <>
          <Button variant="ghost" size="sm" onClick={() => setModalEmployee(true)}>
            Add employee
          </Button>
          <Button variant="primary" size="sm" onClick={() => setModalPayment(true)}>
            <Plus strokeWidth={2.1} />
            Add payment
          </Button>
        </>
      ) : null,
    [canManage]
  );

  useFinanceHeaderActions(headerActions);

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formEmployee.name.trim()) return;
    setSaving(true);
    const { status } = await createPayrollEmployee({ name: formEmployee.name.trim(), identifier: formEmployee.identifier.trim() || undefined });
    setSaving(false);
    if (status === 201) {
      setModalEmployee(false);
      setFormEmployee({ name: "", identifier: "" });
      fetchEmployees();
    }
  };

  const handleCreatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const gross = Math.round(parseFloat(formPayment.gross_amount_cents || "0") * 100);
    if (!formPayment.employee_id || !formPayment.payment_date) return;
    setSaving(true);
    const { status } = await createPayrollPayment({
      employee_id: formPayment.employee_id,
      payment_date: formPayment.payment_date,
      gross_amount_cents: gross,
      note: formPayment.note.trim() || undefined,
    });
    setSaving(false);
    if (status === 201) {
      setModalPayment(false);
      setFormPayment({ employee_id: 0, payment_date: "", gross_amount_cents: "", note: "" });
      fetchPayments();
    }
  };

  return (
    <div>
      {loading && (
        <div style={{ padding: "32px 0", textAlign: "center", color: "var(--muted)", fontSize: 13 }}>
          Loading…
        </div>
      )}

      {!loading && (
        <>
          <div className="table-card" style={{ marginBottom: 16 }}>
            <div className="table-head">
              <div className="t">Employees <span>({employees.length})</span></div>
            </div>
            <div className="table-scroll">
              <table className="data">
                <THead>
                  <TH>Name</TH>
                  <TH>Identifier</TH>
                </THead>
                <TBody>
                  {employees.map((e) => (
                    <TR key={e.id}>
                      <TD className="cell-strong">{e.name}</TD>
                      <TD className="cell-mono">{e.identifier || "—"}</TD>
                    </TR>
                  ))}
                </TBody>
              </table>
            </div>
            {employees.length === 0 && (
              <div style={{ padding: "24px 16px", textAlign: "center", color: "var(--muted-2)", fontSize: 13 }}>
                No employees yet.
              </div>
            )}
          </div>

          <div className="table-card">
            <div className="table-head">
              <div className="t">Payments <span>({payments.length})</span></div>
              <div className="field" style={{ minWidth: 170 }}>
                <select
                  value={employeeFilter}
                  onChange={(e) => setEmployeeFilter(e.target.value === "" ? "" : parseInt(e.target.value, 10))}
                >
                  <option value="">All employees</option>
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>{e.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="table-scroll">
              <table className="data">
                <THead>
                  <TH>Employee</TH>
                  <TH>Date</TH>
                  <TH align="right">Gross</TH>
                  <TH>Note</TH>
                </THead>
                <TBody>
                  {payments.map((p) => (
                    <TR key={p.id}>
                      <TD className="cell-strong">{p.employee_name}</TD>
                      <TD subtle>{new Date(p.payment_date).toLocaleDateString()}</TD>
                      <TD align="right">{formatCents(p.gross_amount_cents)}</TD>
                      <TD subtle>{p.note || "—"}</TD>
                    </TR>
                  ))}
                </TBody>
              </table>
            </div>
            {payments.length === 0 && (
              <div style={{ padding: "24px 16px", textAlign: "center", color: "var(--muted-2)", fontSize: 13 }}>
                No payments.
              </div>
            )}
          </div>
        </>
      )}

      <Modal
        isOpen={modalEmployee}
        onClose={() => setModalEmployee(false)}
        title="Add employee"
        footer={
          <>
            <Button type="button" variant="ghost" onClick={() => setModalEmployee(false)}>Cancel</Button>
            <Button type="submit" form="employee-form" variant="primary" disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </Button>
          </>
        }
      >
        <form id="employee-form" onSubmit={handleCreateEmployee}>
          <div className="dfield">
            <label>Name *</label>
            <input
              type="text"
              placeholder="Full name"
              value={formEmployee.name}
              onChange={(e) => setFormEmployee((f) => ({ ...f, name: e.target.value }))}
              required
            />
          </div>
          <div className="dfield">
            <label>Identifier</label>
            <input
              type="text"
              placeholder="e.g. EMP-004"
              value={formEmployee.identifier}
              onChange={(e) => setFormEmployee((f) => ({ ...f, identifier: e.target.value }))}
            />
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={modalPayment}
        onClose={() => setModalPayment(false)}
        title="Add payment"
        footer={
          <>
            <Button type="button" variant="ghost" onClick={() => setModalPayment(false)}>Cancel</Button>
            <Button type="submit" form="payment-form" variant="primary" disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </Button>
          </>
        }
      >
        <form id="payment-form" onSubmit={handleCreatePayment}>
          <div className="dfield">
            <label>Employee *</label>
            <select
              value={formPayment.employee_id}
              onChange={(e) => setFormPayment((f) => ({ ...f, employee_id: parseInt(e.target.value, 10) }))}
              required
            >
              <option value={0}>Select</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
          </div>
          <div className="dfield">
            <label>Payment date *</label>
            <input
              type="date"
              value={formPayment.payment_date}
              onChange={(e) => setFormPayment((f) => ({ ...f, payment_date: e.target.value }))}
              required
            />
          </div>
          <div className="dfield">
            <label>Gross amount (USD)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={formPayment.gross_amount_cents}
              onChange={(e) => setFormPayment((f) => ({ ...f, gross_amount_cents: e.target.value }))}
            />
          </div>
          <div className="dfield">
            <label>Note</label>
            <input
              type="text"
              placeholder="Optional"
              value={formPayment.note}
              onChange={(e) => setFormPayment((f) => ({ ...f, note: e.target.value }))}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
