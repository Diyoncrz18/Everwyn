import {
  MeetingDialog,
  type Category,
  type Meeting,
  type ProjectOption,
} from "@/components/forms";
import { formatDay } from "@/lib/format";

export function MeetingList({
  meetings,
  categories,
  projects,
  showProject,
}: {
  meetings: Meeting[];
  categories: Category[];
  projects: ProjectOption[];
  showProject?: boolean;
}) {
  return (
    <ul className="grid gap-1">
      {meetings.map((meeting) => (
        <li key={meeting.id}>
          <MeetingDialog
            meeting={meeting}
            categories={categories}
            projects={projects}
            showProject={showProject}
            trigger={
              <button className="flex w-full items-stretch gap-3 rounded-md p-2 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50">
                <span
                  aria-hidden
                  style={{ backgroundColor: meeting.category?.color }}
                  className="w-1 shrink-0 rounded-full bg-foreground"
                />
                <span className="min-w-0">
                  <span className="block truncate font-medium">
                    {meeting.title}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {formatDay(meeting.date, {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                    })}
                    , {meeting.start.replace(":", ".")}
                  </span>
                </span>
              </button>
            }
          />
        </li>
      ))}
    </ul>
  );
}
