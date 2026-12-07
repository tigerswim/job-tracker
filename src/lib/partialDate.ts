// src/lib/partialDate.ts — month/year pickers for experience and education dates.
// Values are "YYYY-MM", or partial "YYYY-" / "-MM" while only one part is chosen.

// Helper function to get month options
export const getMonthOptions = () => {
  const months = [
    { value: "01", label: "Jan" },
    { value: "02", label: "Feb" },
    { value: "03", label: "Mar" },
    { value: "04", label: "Apr" },
    { value: "05", label: "May" },
    { value: "06", label: "Jun" },
    { value: "07", label: "Jul" },
    { value: "08", label: "Aug" },
    { value: "09", label: "Sep" },
    { value: "10", label: "Oct" },
    { value: "11", label: "Nov" },
    { value: "12", label: "Dec" },
  ];
  return months;
};

// Helper function to get year options
export const getYearOptions = () => {
  const currentYear = new Date().getFullYear();
  const years = [];
  for (let year = 1970; year <= currentYear + 1; year++) {
    years.push({ value: year.toString(), label: year.toString() });
  }
  return years.reverse(); // Most recent years first
};

// Date helper functions
export const parseDate = (
  dateString: string | undefined | null,
): { month: string; year: string } => {
  if (!dateString || typeof dateString !== "string") {
    return { month: "", year: "" };
  }

  // Handle partial dates like "2020-" or "-04"
  if (dateString.includes("-")) {
    const parts = dateString.split("-");
    return {
      year: parts[0] || "",
      month: parts[1] || "",
    };
  }

  return { month: "", year: "" };
};

export const combineDate = (month: string, year: string): string => {
  // If both are empty, return empty
  if (!month && !year) return "";

  // If one is missing, still create a partial date string
  const paddedMonth = month ? month.padStart(2, "0") : "";
  const yearPart = year || "";

  // Return in YYYY-MM format, even if one part is empty
  if (yearPart && paddedMonth) {
    return `${yearPart}-${paddedMonth}`;
  } else if (yearPart) {
    return `${yearPart}-`;
  } else if (paddedMonth) {
    return `-${paddedMonth}`;
  }

  return "";
};
