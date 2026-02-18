import { Button, Container, Input, Section } from "@/components/ui";

export default function Newsletter() {
  return (
    <Section tone="light" size="default">
      <Container>
        <div className="space-y-6 text-center">
          <p className="text-xs uppercase tracking-[0.4em] text-slate-500">
            Drop alerts
          </p>
          <h2 className="text-3xl font-semibold text-slate-900 sm:text-4xl">
            Be first in line when colors drop.
          </h2>
          <p className="mx-auto max-w-2xl text-sm text-slate-600 sm:text-base">
            Limited runs disappear fast. Join the crew for early access, restock
            alerts, and behind-the-scenes testing sessions.
          </p>
          <form className="flex flex-col justify-center gap-3 pt-4 sm:flex-row">
            <Input
              type="email"
              placeholder="Enter your email"
              required
              tone="light"
              className="w-full sm:w-72"
            />
            <Button type="submit" variant="primary" size="md">
              Subscribe
            </Button>
          </form>
          <p className="text-xs text-slate-400">
            No Spam! Except in our musubi&apos;s
          </p>
        </div>
      </Container>
    </Section>
  );
}
