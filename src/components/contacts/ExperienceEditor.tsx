"use client";

import { useCallback, type Dispatch, type SetStateAction } from "react";
import { ExperienceEntry } from "@/lib/supabase";
import { Briefcase, Plus, Minus } from "lucide-react";
import ResizableTextArea from "@/components/ui/ResizableTextArea";
import { getMonthOptions, getYearOptions, parseDate, combineDate } from "@/lib/partialDate";

/** Work-experience entries with month/year pickers. Empty entries are dropped on save by ContactForm. */
export default function ExperienceEditor({
  value,
  setValue,
}: {
  value: ExperienceEntry[];
  setValue: Dispatch<SetStateAction<ExperienceEntry[]>>;
}) {
  // Experience handlers
  const addExperience = useCallback(() => {
    const newExp: ExperienceEntry = {
      id: `temp-${Date.now()}`,
      company: "",
      title: "",
      start_date: "",
      end_date: "",
      is_current: false,
      description: "",
    };
    setValue((prev) => [...prev, newExp]);
  }, [setValue]);

  const removeExperience = useCallback((index: number) => {
    setValue((prev) => {
      const updated = prev.filter((_, i) => i !== index);
      return updated;
    });
  }, [setValue]);

  const updateExperience = useCallback(
    (index: number, field: keyof ExperienceEntry, value: string | boolean) => {
      setValue((prev) => {
        const updated = prev.map((exp, i) =>
          i === index ? { ...exp, [field]: value } : exp,
        );
        return updated;
      });
    },
    [setValue],
  );

  // Specific date update handlers for value
  const updateExperienceDate = useCallback(
    (
      index: number,
      dateField: "start_date" | "end_date",
      dateType: "month" | "year",
      newValue: string,
    ) => {
      setValue((prev) => {
        const updated = prev.map((exp, i) => {
          if (i !== index) return exp;

          const currentDate = parseDate(exp[dateField]);

          const updatedDate = {
            month: dateType === "month" ? newValue : currentDate.month,
            year: dateType === "year" ? newValue : currentDate.year,
          };

          const newDateString = combineDate(
            updatedDate.month,
            updatedDate.year,
          );

          return { ...exp, [dateField]: newDateString };
        });

        return updated;
      });
    },
    [setValue],
  );

  const monthOptions = getMonthOptions();
  const yearOptions = getYearOptions();

  // Professional Background - COMET SECTION: Work Experience - Multiple entries expected
  return (
    <section
      className="space-y-6"
      data-form-section="work-experience"
      data-linkedin-section="experience"
    >
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <div className="flex items-center space-x-2 text-slate-700">
          <Briefcase className="w-5 h-5" />
          <h3 className="font-semibold">Work Experience</h3>
        </div>
        <button
          type="button"
          onClick={addExperience}
          className="btn-secondary text-sm flex items-center space-x-1"
        >
          <Plus className="w-4 h-4" />
          <span>Add Role</span>
        </button>
      </div>

      {value.map((exp, index) => {
        const startDate = parseDate(exp.start_date);
        const endDate = parseDate(exp.end_date);
        return (
          <fieldset
            key={exp.id}
            className="bg-slate-50 rounded-lg p-4 border border-slate-200 space-y-4"
            data-section="experience"
            data-section-index={index}
            data-linkedin-section="work-experience"
          >
            <div className="flex justify-between items-start">
              <legend className="font-medium text-slate-700">
                Role {index + 1}
              </legend>
              <button
                type="button"
                onClick={() => removeExperience(index)}
                className="text-red-500 hover:text-red-700 p-1"
                aria-label={`Remove experience role ${index + 1}`}
              >
                <Minus className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="form-group">
                <label
                  className="form-label"
                  htmlFor={`experience-${index}-company`}
                >
                  Company
                </label>
                <input
                  type="text"
                  id={`experience-${index}-company`}
                  value={exp.company || ""}
                  onChange={(e) =>
                    updateExperience(index, "company", e.target.value)
                  }
                  className="input"
                  placeholder="Company name"
                  data-field="experience-company"
                  data-field-type="experience"
                  data-field-index={index}
                  data-linkedin-field="experience-company"
                  aria-label={`Company name for experience ${index + 1}`}
                />
              </div>

              <div className="form-group">
                <label
                  className="form-label"
                  htmlFor={`experience-${index}-title`}
                >
                  Job Title
                </label>
                <input
                  type="text"
                  id={`experience-${index}-title`}
                  value={exp.title || ""}
                  onChange={(e) =>
                    updateExperience(index, "title", e.target.value)
                  }
                  className="input"
                  placeholder="Job title"
                  data-field="experience-title"
                  data-field-type="experience"
                  data-field-index={index}
                  data-linkedin-field="experience-job-title"
                  aria-label={`Job title for experience ${index + 1}`}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Start Date</label>
                <div
                  className="flex gap-2"
                  data-date-group="start-date"
                  data-field-index={index}
                >
                  <select
                    id={`experience-${index}-start-month`}
                    value={startDate.month}
                    onChange={(e) => {
                      updateExperienceDate(
                        index,
                        "start_date",
                        "month",
                        e.target.value,
                      );
                    }}
                    className="input flex-1"
                    data-field="experience-start-month"
                    data-field-type="experience"
                    data-field-index={index}
                    data-date-type="month"
                    data-date-field="start"
                    data-linkedin-field="experience-start-month"
                    data-accepts="01-12, Jan-Dec, January-December"
                    aria-label={`Start month for experience ${index + 1}`}
                  >
                    <option value="">Select Month</option>
                    {monthOptions.map((month) => (
                      <option key={month.value} value={month.value}>
                        {month.label}
                      </option>
                    ))}
                  </select>
                  <select
                    id={`experience-${index}-start-year`}
                    value={startDate.year}
                    onChange={(e) => {
                      updateExperienceDate(
                        index,
                        "start_date",
                        "year",
                        e.target.value,
                      );
                    }}
                    className="input flex-1"
                    data-field="experience-start-year"
                    data-field-type="experience"
                    data-field-index={index}
                    data-date-type="year"
                    data-date-field="start"
                    data-linkedin-field="experience-start-year"
                    data-accepts="YYYY, 2020-2025"
                    aria-label={`Start year for experience ${index + 1}`}
                  >
                    <option value="">Select Year</option>
                    {yearOptions.map((year) => (
                      <option key={year.value} value={year.value}>
                        {year.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group">
                <div className="flex items-center justify-between mb-2">
                  <label className="form-label">End Date</label>
                  <label
                    className="flex items-center space-x-2 text-sm"
                    htmlFor={`experience-${index}-current`}
                  >
                    <input
                      type="checkbox"
                      id={`experience-${index}-current`}
                      checked={exp.is_current}
                      onChange={(e) => {
                        updateExperience(
                          index,
                          "is_current",
                          e.target.checked,
                        );
                        if (e.target.checked) {
                          updateExperience(index, "end_date", "");
                        }
                      }}
                      className="rounded"
                      data-field="experience-is-current"
                      data-field-type="experience"
                      data-field-index={index}
                      data-linkedin-field="experience-current-role"
                      data-accepts="true, false, present, current"
                      aria-label={`Mark experience ${index + 1} as current role`}
                    />
                    <span>Current role</span>
                  </label>
                </div>
                <div
                  className="flex gap-2"
                  data-date-group="end-date"
                  data-field-index={index}
                >
                  <select
                    id={`experience-${index}-end-month`}
                    value={endDate.month}
                    onChange={(e) => {
                      updateExperienceDate(
                        index,
                        "end_date",
                        "month",
                        e.target.value,
                      );
                    }}
                    className="input flex-1"
                    disabled={exp.is_current}
                    data-field="experience-end-month"
                    data-field-type="experience"
                    data-field-index={index}
                    data-date-type="month"
                    data-date-field="end"
                    data-linkedin-field="experience-end-month"
                    data-accepts="01-12, Jan-Dec, January-December, Present"
                    aria-label={`End month for experience ${index + 1}`}
                  >
                    <option value="">Select Month</option>
                    {monthOptions.map((month) => (
                      <option key={month.value} value={month.value}>
                        {month.label}
                      </option>
                    ))}
                  </select>
                  <select
                    id={`experience-${index}-end-year`}
                    value={endDate.year}
                    onChange={(e) => {
                      updateExperienceDate(
                        index,
                        "end_date",
                        "year",
                        e.target.value,
                      );
                    }}
                    className="input flex-1"
                    disabled={exp.is_current}
                    data-field="experience-end-year"
                    data-field-type="experience"
                    data-field-index={index}
                    data-date-type="year"
                    data-date-field="end"
                    data-linkedin-field="experience-end-year"
                    data-accepts="YYYY, 2020-2025, Present"
                    aria-label={`End year for experience ${index + 1}`}
                  >
                    <option value="">Select Year</option>
                    {yearOptions.map((year) => (
                      <option key={year.value} value={year.value}>
                        {year.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="form-group mt-3">
              <label
                className="form-label"
                htmlFor={`experience-${index}-description`}
              >
                Description
              </label>
              <ResizableTextArea
                id={`experience-${index}-description`}
                value={exp.description || ""}
                onChange={(e) =>
                  updateExperience(index, "description", e.target.value)
                }
                placeholder="Key responsibilities, achievements, technologies used..."
                minHeight={80}
                maxHeight={300}
              />
            </div>
          </fieldset>
        );
      })}
    </section>
  );
}
