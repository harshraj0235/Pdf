export default function StatusBadge({ status }: { status: string }) {
  const cls = status === "PAID" ? "green" : status === "REFUNDED" || status === "DISPUTED" || status === "FAILED" ? "red" : "";
  return <span className={`badge ${cls}`}>{status.toLowerCase()}</span>;
}
