import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Mail, AtSign, Type, FileText, ClipboardCheck, Sparkles, Loader2 } from "lucide-react";
import { getRecipient, buildComposeUrl } from "@/lib/gmailCompose";
import { useToast } from "@/components/ui/use-toast";

function CopyButton({ value, label, compact, icon: Icon, disabled }) {
  const [copied, setCopied] = useState(false);

  const handle = async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      /* clipboard unavailable — ignore */
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      onClick={handle}
      disabled={disabled || !value}
      title={label}
      className="h-7 text-xs border-orange-500/40 text-orange-200 hover:bg-orange-500/15 hover:text-orange-100 hover:border-orange-400/60 disabled:opacity-40"
    >
      {copied ? (
        <ClipboardCheck className="w-3.5 h-3.5 text-orange-300" />
      ) : (
        <Icon className="w-3.5 h-3.5" />
      )}
      {copied ? (compact ? "" : "Copied!") : compact ? "" : label}
    </Button>
  );
}

export default function GmailDraftButton({ prospect, compact = false }) {
  const { toast } = useToast();
  const recipient = getRecipient(prospect);
  const hasEmail = !!recipient;

  const [generating, setGenerating] = useState(false);
  const [generated, setGenerated] = useState(null); // { subject, body }

  const generate = async () => {
    setGenerating(true);
    try {
      const res = await base44.functions.invoke("generateEmail", { prospect });
      if (res.data?.error) throw new Error(res.data.error);
      setGenerated({ subject: res.data.subject, body: res.data.body });
      return res.data;
    } catch (e) {
      toast({
        title: "Couldn't generate email",
        description: e.message,
        variant: "destructive",
      });
      return null;
    } finally {
      setGenerating(false);
    }
  };

  const openGmail = async () => {
    if (!hasEmail) return;
    let data = generated;
    if (!data) data = await generate();
    if (!data) return;
    const url = buildComposeUrl({ to: recipient, subject: data.subject, body: data.body });
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const subject = generated?.subject || "";
  const body = generated?.body || "";

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Button
        type="button"
        size="sm"
        disabled={!hasEmail || generating}
        onClick={openGmail}
        title={hasEmail ? "Generate a personalized email and open Gmail" : "No email available for this business"}
        className="h-7 text-xs font-semibold bg-orange-500 text-black hover:bg-orange-400 disabled:opacity-50 disabled:hover:bg-orange-500 shadow-[0_0_18px_-4px_rgba(249,115,22,0.7)]"
      >
        {generating ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : generated ? (
          <Mail className="w-3.5 h-3.5" />
        ) : (
          <Sparkles className="w-3.5 h-3.5" />
        )}
        {generating
          ? compact ? "" : "Writing…"
          : generated
          ? compact ? "Draft" : "Open Gmail Draft"
          : compact ? "AI Email" : "Generate AI Email"}
      </Button>

      <CopyButton value={recipient} label="Copy Email" compact={compact} icon={AtSign} />
      <CopyButton value={subject} label="Copy Subject" compact={compact} icon={Type} disabled={!generated} />
      <CopyButton value={body} label="Copy Email Body" compact={compact} icon={FileText} disabled={!generated} />

      {!hasEmail && (
        <span className="text-[11px] leading-tight text-rose-400/90 italic">
          {compact ? "No email available" : "No email available for this business."}
        </span>
      )}
    </div>
  );
}