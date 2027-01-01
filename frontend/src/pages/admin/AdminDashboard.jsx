import AccountOverview from
  "../../components/account/AccountOverview";

export default function AdminDashboard() {
  return (
    <AccountOverview
      description={
        "Manage the Maithili marketplace, " +
        "oversee platform activities and " +
        "maintain a trusted shopping experience."
      }
    />
  );
}