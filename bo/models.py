from django.conf import settings
from django.contrib.contenttypes.fields import GenericForeignKey
from django.contrib.contenttypes.models import ContentType
from django.db import models


class BackofficePermission(models.Model):
    """
    Proxy model that exists solely to register custom backoffice permissions
    with Django's auth framework. No database table is created.
    """

    class Meta:
        managed = False
        default_permissions = ()
        permissions = [
            ("view_dashboard", "Can view dashboard & analytics"),
            ("manage_dashboard", "Can manage dashboard"),
            ("view_orders", "Can view orders"),
            ("manage_orders", "Can create/edit/update orders"),
            ("view_products", "Can view products"),
            ("manage_products", "Can create/edit/delete products"),
            ("view_inventory", "Can view inventory & stock levels"),
            ("manage_inventory", "Can adjust stock & movements"),
            ("view_customers", "Can view customers"),
            ("manage_customers", "Can edit customer info"),
            ("view_discounts", "Can view discount analytics"),
            ("manage_discounts", "Can manage discounts"),
            ("view_finance", "Can view finance & accounting"),
            ("manage_settings", "Can manage backoffice settings"),
            ("view_product_tags", "Can view product tags (shop filters)"),
            ("manage_product_tags", "Can create/edit/delete product tags"),
            ("view_purchases", "Can view purchases & expenses"),
            ("manage_purchases", "Can create/edit purchases & expenses"),
            ("view_payroll", "Can view payroll records"),
            ("manage_payroll", "Can manage payroll records"),
            ("view_deductions", "Can view time & mileage (tax deductions)"),
            ("manage_deductions", "Can manage time & mileage entries"),
            ("view_bank_transactions", "Can view bank transactions"),
            ("manage_bank_transactions", "Can import and manage bank transactions"),
        ]


class AuditLog(models.Model):
    """Tracks all staff actions in the backoffice for accountability."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="audit_logs",
    )
    action = models.CharField(max_length=80)
    target_type = models.CharField(max_length=50, blank=True)
    target_id = models.CharField(max_length=80, blank=True)
    detail = models.JSONField(default=dict, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["user", "-created_at"]),
            models.Index(fields=["action", "-created_at"]),
            models.Index(fields=["target_type", "target_id"]),
        ]

    def __str__(self):
        return f"[{self.created_at:%Y-%m-%d %H:%M}] {self.user} → {self.action}"


class StaffRequirePasswordChange(models.Model):
    """
    One record per staff user who must change their password on next login.
    Created when inviting with "force password change"; removed after they set a new password.
    """
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="staff_require_password_change",
    )

    class Meta:
        db_table = "bo_staff_require_password_change"


class CompanySettings(models.Model):
    """
    Single-row company details for invoices and tax reports.
    Used for: company name, address, VAT number; and next sequential invoice number.
    """
    company_name = models.CharField(max_length=200, blank=True)
    company_address = models.TextField(blank=True)
    vat_number = models.CharField(max_length=32, blank=True)
    next_invoice_number = models.PositiveIntegerField(default=1)

    class Meta:
        db_table = "bo_company_settings"
        verbose_name = "Company settings"
        verbose_name_plural = "Company settings"

    @classmethod
    def get_singleton(cls):
        """Get or create the single company settings row (id=1)."""
        obj, _ = cls.objects.get_or_create(pk=1, defaults={"next_invoice_number": 1})
        return obj


def document_upload_path(instance, filename):
    """Store under bo/documents/<kind>/ for easier retention policy (e.g. 7-year)."""
    import uuid
    safe = (filename or "file").replace(" ", "_")[:80]
    unique = uuid.uuid4().hex[:8]
    return f"bo/documents/{instance.kind}/{instance.object_id}_{unique}_{safe}"


class Document(models.Model):
    """
    Generic document attached to an entity (Order, later Purchase, Payroll).
    Used for outgoing invoices (P0), receipts, payslips (P1).
    Retention: keep for 7 years for tax compliance (document in policy).
    """
    KIND_OUTGOING_INVOICE = "outgoing_invoice"
    KIND_INCOMING_INVOICE = "incoming_invoice"
    KIND_RECEIPT = "receipt"
    KIND_PAYSLIP = "payslip"
    KIND_CHOICES = [
        (KIND_OUTGOING_INVOICE, "Outgoing invoice"),
        (KIND_INCOMING_INVOICE, "Incoming invoice"),
        (KIND_RECEIPT, "Receipt"),
        (KIND_PAYSLIP, "Payslip"),
    ]

    content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE)
    object_id = models.PositiveIntegerField()
    content_object = GenericForeignKey("content_type", "object_id")

    kind = models.CharField(max_length=32, choices=KIND_CHOICES, db_index=True)
    file = models.FileField(upload_to=document_upload_path, max_length=255)
    uploaded_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-uploaded_at"]
        indexes = [
            models.Index(fields=["content_type", "object_id"]),
        ]
        db_table = "bo_document"

    def __str__(self):
        return f"{self.get_kind_display()} #{self.object_id} ({self.uploaded_at.date()})"


class Purchase(models.Model):
    """
    Expense / purchase entry for VAT deduction and record-keeping.
    Documents (receipts) are attached via Document model (content_type=Purchase, kind=receipt/incoming_invoice).
    """
    CATEGORY_STOCK = "stock"
    CATEGORY_MARKETING = "marketing"
    CATEGORY_SHIPPING = "shipping"
    CATEGORY_PROFESSIONAL_FEES = "professional_fees"
    CATEGORY_OTHER = "other"
    CATEGORY_CHOICES = [
        (CATEGORY_STOCK, "Stock"),
        (CATEGORY_MARKETING, "Marketing"),
        (CATEGORY_SHIPPING, "Shipping"),
        (CATEGORY_PROFESSIONAL_FEES, "Professional fees"),
        (CATEGORY_OTHER, "Other"),
    ]

    supplier_name = models.CharField(max_length=200)
    supplier_vat_id = models.CharField(max_length=32, blank=True)
    invoice_number = models.CharField(max_length=64, blank=True)
    invoice_date = models.DateField(null=True, blank=True)
    supply_date = models.DateField(null=True, blank=True)
    description = models.TextField(blank=True)
    amount_ex_vat_cents = models.PositiveIntegerField(default=0)
    vat_rate_percent = models.PositiveSmallIntegerField(default=21)
    vat_cents = models.PositiveIntegerField(default=0)
    amount_incl_vat_cents = models.PositiveIntegerField(default=0)
    category = models.CharField(max_length=32, choices=CATEGORY_CHOICES, default=CATEGORY_OTHER, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-invoice_date", "-created_at"]
        db_table = "bo_purchase"
        indexes = [
            models.Index(fields=["invoice_date"]),
            models.Index(fields=["category"]),
        ]

    def __str__(self):
        return f"{self.supplier_name} — {self.invoice_number or 'n/a'} ({self.invoice_date})"


class TaxDeadline(models.Model):
    """Configurable tax deadlines (VAT return, income tax, payroll) for calendar and reminders."""
    TYPE_VAT_QUARTERLY = "vat_quarterly"
    TYPE_VAT_MONTHLY = "vat_monthly"
    TYPE_INCOME_TAX = "income_tax_annual"
    TYPE_PAYROLL = "payroll_monthly"
    TYPE_CHOICES = [
        (TYPE_VAT_QUARTERLY, "VAT return (quarterly)"),
        (TYPE_VAT_MONTHLY, "VAT return (monthly)"),
        (TYPE_INCOME_TAX, "Income tax (annual)"),
        (TYPE_PAYROLL, "Payroll (monthly)"),
    ]

    deadline_type = models.CharField(max_length=32, choices=TYPE_CHOICES, db_index=True)
    due_date = models.DateField(db_index=True)
    reminder_days = models.PositiveSmallIntegerField(default=7, help_text="Remind this many days before due")
    label = models.CharField(max_length=128, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["due_date"]
        db_table = "bo_tax_deadline"

    def __str__(self):
        return f"{self.get_deadline_type_display()} — {self.due_date}"


class PayrollEmployee(models.Model):
    """Employee for payroll record-keeping (no calculation)."""
    name = models.CharField(max_length=200)
    identifier = models.CharField(max_length=64, blank=True, help_text="Optional employee ID or reference")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]
        db_table = "bo_payroll_employee"

    def __str__(self):
        return self.name


class PayrollPayment(models.Model):
    """Payment record (gross amount, date); payslip attached via Document."""
    employee = models.ForeignKey(PayrollEmployee, on_delete=models.CASCADE, related_name="payments")
    payment_date = models.DateField(db_index=True)
    gross_amount_cents = models.PositiveIntegerField(default=0)
    note = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-payment_date", "-created_at"]
        db_table = "bo_payroll_payment"
        indexes = [models.Index(fields=["employee", "payment_date"])]

    def __str__(self):
        return f"{self.employee.name} — {self.payment_date} ({self.gross_amount_cents}¢)"


class TimeEntry(models.Model):
    """Time logged for tax deductions (e.g. work-from-home, travel). Evidence for accountant."""
    CATEGORY_WORK_FROM_HOME = "work_from_home"
    CATEGORY_TRAVEL = "travel"
    CATEGORY_OTHER = "other"
    CATEGORY_CHOICES = [
        (CATEGORY_WORK_FROM_HOME, "Work from home"),
        (CATEGORY_TRAVEL, "Travel"),
        (CATEGORY_OTHER, "Other"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="bo_time_entries",
    )
    date = models.DateField(db_index=True)
    hours = models.DecimalField(max_digits=5, decimal_places=2)
    description = models.CharField(max_length=255, blank=True)
    category = models.CharField(max_length=32, choices=CATEGORY_CHOICES, default=CATEGORY_OTHER, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-date", "-created_at"]
        db_table = "bo_time_entry"
        indexes = [models.Index(fields=["date"])]

    def __str__(self):
        return f"{self.date} — {self.hours}h ({self.get_category_display()})"


class MileageEntry(models.Model):
    """Mileage / km logged for business travel (tax deduction evidence)."""
    PURPOSE_BUSINESS = "business"
    PURPOSE_CLIENT = "client_visit"
    PURPOSE_OTHER = "other"
    PURPOSE_CHOICES = [
        (PURPOSE_BUSINESS, "Business"),
        (PURPOSE_CLIENT, "Client visit"),
        (PURPOSE_OTHER, "Other"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="bo_mileage_entries",
    )
    date = models.DateField(db_index=True)
    km = models.DecimalField(max_digits=8, decimal_places=2)
    description = models.CharField(max_length=255, blank=True, help_text="e.g. from/to or purpose")
    purpose = models.CharField(max_length=32, choices=PURPOSE_CHOICES, default=PURPOSE_BUSINESS, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-date", "-created_at"]
        db_table = "bo_mileage_entry"
        indexes = [models.Index(fields=["date"])]

    def __str__(self):
        return f"{self.date} — {self.km} km ({self.get_purpose_display()})"


class BankTransaction(models.Model):
    """Imported bank statement line. Optional link to order/purchase for reconciliation."""
    date = models.DateField(db_index=True)
    amount_cents = models.IntegerField(help_text="Positive = credit, negative = debit")
    currency = models.CharField(max_length=3, default="EUR")
    counterparty_name = models.CharField(max_length=200, blank=True)
    counterparty_iban = models.CharField(max_length=34, blank=True)
    reference = models.CharField(max_length=500, blank=True)
    imported_at = models.DateTimeField(auto_now_add=True, db_index=True)
    source_file = models.CharField(max_length=255, blank=True)
    order = models.ForeignKey(
        "store.Order",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="bank_transactions",
    )
    purchase = models.ForeignKey(
        Purchase,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="bank_transactions",
    )

    class Meta:
        ordering = ["-date", "-imported_at"]
        db_table = "bo_bank_transaction"
        indexes = [
            models.Index(fields=["date"]),
            models.Index(fields=["order_id"]),
            models.Index(fields=["purchase_id"]),
        ]

    def __str__(self):
        return f"{self.date} — {self.amount_cents}¢ {self.counterparty_name or self.reference[:30]}"


class StorefrontCopy(models.Model):
    """
    Key-value store for storefront copy (headings, labels, CTAs).
    Key scheme: {area}.{section}.{field} e.g. home.hero.headline.
    DB stores overrides; defaults are merged in API layer.
    """
    key = models.CharField(max_length=200, unique=True, db_index=True)
    value = models.TextField(blank=True)
    updated_at = models.DateTimeField(auto_now=True, db_index=True)

    class Meta:
        ordering = ["key"]
        db_table = "bo_storefront_copy"
        verbose_name = "Storefront copy"
        verbose_name_plural = "Storefront copy"

    def __str__(self):
        return self.key
