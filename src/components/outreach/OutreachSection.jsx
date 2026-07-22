import { useDailyOutreach } from "@/hooks/useDailyOutreach";
import OutreachDashboard from "./OutreachDashboard";
import WeeklyProgress from "./WeeklyProgress";
import FollowUpQueue from "./FollowUpQueue";

// Single owner of the outreach hook so all sub-sections stay in sync.
export default function OutreachSection() {
  const outreach = useDailyOutreach();
  return (
    <div className="space-y-4">
      <OutreachDashboard {...outreach} />
      <WeeklyProgress history={outreach.history} />
      <FollowUpQueue />
    </div>
  );
}