import { useState, useMemo } from "react";

const HOURS = Array.from({ length: 15 }, (_, i) => i + 7);

//indicates start of new week
function startOfWeek(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - d.getDay()); 
    return d;
}

//To highlight today by comparing a tasks date to the current date
function isToday(a, b) {
    return (
        a.getFullYear() === b.getFullYear() &&
        a.getMonth() === b.getMonth() &&
        a.getDate() === b.getDate()
    );
}

//just changing military time to standard 3:00pm, 12:00pm time
function formatHour(hour) {
    const suffix = hour >= 12 ? "PM" : "AM";
    const display = hour % 12 === 0 ? 12 : hour % 12;
    return `${display} ${suffix}`;
}

export default function ScheduleView({ tasks, onToggleComplete }) {
    const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));


    const weekDays = useMemo(() => {
        return Array.from({ length: 7 }, (_, i) => {
            const d = new Date(weekStart);
            d.setDate(d.getDate() + i);
            return d;
        });
    }, [weekStart]);

    const { timedByDayAndHour, unscheduled } = useMemo(() => {
        const map = {};
        const noDate = [];

        for (const task of tasks) {
            if (!task.dueDate) {
                noDate.push(task);
                continue;
            }

        const due = new Date(task.dueDate);
        if (Number.isNaN(due.getTime())) {
            noDate.push(task);
            continue;
        }

        const key = `${due.getFullYear()}-${due.getMonth()}-${due.getDate()}-${due.getHours()}`;
        if (!map[key]) map[key] = [];
        map[key].push(task);
        }

        return { timedByDayAndHour: map, unscheduled: noDate };
    }, [tasks]);


    const shiftWeek = (delta) => {
        setWeekStart((prev) => {
            const next = new Date(prev);
            next.setDate(next.getDate() + delta * 7);
            return next;
        });
    };

return (
    <div className="schedule-view">
      <div className="schedule-nav">
        <button onClick={() => shiftWeek(-1)}>Prev</button>
        <button onClick={() => setWeekStart(startOfWeek(new Date()))}>Today</button>
        <button onClick={() => shiftWeek(1)}>Next</button>
        <span>
          {weekDays[0].toLocaleDateString(undefined, { month: "short", day: "numeric" })} –{" "}
          {weekDays[6].toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
        </span>
      </div>
      <table className="schedule-grid">
        <thead>
          <tr>
            <th />
            {weekDays.map((day) => (
              <th
                key={day.toISOString()}
                data-today={isToday(day, new Date()) || undefined}
              >
                {day.toLocaleDateString(undefined, { weekday: "short", day: "numeric" })}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {HOURS.map((hour) => (
            <tr key={hour}>
              <th>{formatHour(hour)}</th>
              {weekDays.map((day) => {
                const key = `${day.getFullYear()}-${day.getMonth()}-${day.getDate()}-${hour}`;
                const slotTasks = timedByDayAndHour[key] || [];

                return (
                  <td key={key}>
                    {slotTasks.map((task) => (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => onToggleComplete?.(task)}
                        title={task.description || task.title}
                        data-completed={task.completed || undefined}
                      >
                        {task.title}
                      </button>
                    ))}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {unscheduled.length > 0 && (
        <div className="schedule-unscheduled">
          <h4>Unscheduled ({unscheduled.length})</h4>
          <ul>
            {unscheduled.map((task) => (
              <li key={task.id}>{task.title}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}