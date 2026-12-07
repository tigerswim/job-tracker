"use client";

import { useCallback, type Dispatch, type SetStateAction } from "react";
import { EducationEntry } from "@/lib/supabase";
import { GraduationCap, Plus, Minus } from "lucide-react";
import { getMonthOptions, getYearOptions, parseDate, combineDate } from "@/lib/partialDate";

/** Education entries with month/year pickers. Empty entries are dropped on save by ContactForm. */
export default function EducationEditor({
  value,
  setValue,
}: {
  value: EducationEntry[];
  setValue: Dispatch<SetStateAction<EducationEntry[]>>;
}) {
  // Education handlers
  const addEducation = useCallback(() => {
    const newEdu: EducationEntry = {
      id: `temp-${Date.now()}`,
      institution: "",
      degree_and_field: "",
      year: "",
      notes: "",
    };
    setValue((prev) => [...prev, newEdu]);
  }, [setValue]);

  const removeEducation = useCallback((index: number) => {
    setValue((prev) => {
      const updated = prev.filter((_, i) => i !== index);
      return updated;
    });
  }, [setValue]);

  const updateEducation = useCallback(
    (index: number, field: keyof EducationEntry, value: string) => {
      setValue((prev) => {
        const updated = prev.map((edu, i) =>
          i === index ? { ...edu, [field]: value } : edu,
        );
        return updated;
      });
    },
    [setValue],
  );

  const updateEducationDate = useCallback(
    (index: number, dateType: "month" | "year", newValue: string) => {
      setValue((prev) => {
        const updated = prev.map((edu, i) => {
          if (i !== index) return edu;

          const currentDate = parseDate(edu.year);

          const updatedDate = {
            month: dateType === "month" ? newValue : currentDate.month,
            year: dateType === "year" ? newValue : currentDate.year,
          };

          const newDateString = combineDate(
            updatedDate.month,
            updatedDate.year,
          );

          return { ...edu, year: newDateString };
        });

        return updated;
      });
    },
    [setValue],
  );

  const monthOptions = getMonthOptions();
  const yearOptions = getYearOptions();

  // Education Section - COMET SECTION: Education - Multiple entries expected
  return (
    <section
      className="space-y-6"
      data-form-section="education"
      data-linkedin-section="education"
    >
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <div className="flex items-center space-x-2 text-slate-700">
          <GraduationCap className="w-5 h-5" />
          <h3 className="font-semibold">Education</h3>
        </div>
        <button
          type="button"
          onClick={addEducation}
          className="btn-secondary text-sm flex items-center space-x-1"
        >
          <Plus className="w-4 h-4" />
          <span>Add Education</span>
        </button>
      </div>

      {value.map((edu, index) => {
        const eduDate = parseDate(edu.year);
        return (
          <fieldset
            key={edu.id}
            className="bg-slate-50 rounded-lg p-4 border border-slate-200 space-y-4"
            data-section="education"
            data-section-index={index}
            data-linkedin-section="education"
          >
            <div className="flex justify-between items-start">
              <legend className="font-medium text-slate-700">
                Education {index + 1}
              </legend>
              <button
                type="button"
                onClick={() => removeEducation(index)}
                className="text-red-500 hover:text-red-700 p-1"
                aria-label={`Remove education ${index + 1}`}
              >
                <Minus className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="form-group">
                <label
                  className="form-label"
                  htmlFor={`education-${index}-institution`}
                >
                  Institution
                </label>
                <input
                  type="text"
                  id={`education-${index}-institution`}
                  value={edu.institution || ""}
                  onChange={(e) =>
                    updateEducation(
                      index,
                      "institution",
                      e.target.value,
                    )
                  }
                  className="input"
                  placeholder="University name"
                  data-field="education-institution"
                  data-field-type="education"
                  data-field-index={index}
                  data-linkedin-field="education-school"
                  aria-label={`Institution name for education ${index + 1}`}
                />
              </div>

              <div className="form-group">
                <label
                  className="form-label"
                  htmlFor={`education-${index}-degree`}
                >
                  Degree & Field
                </label>
                <input
                  type="text"
                  id={`education-${index}-degree`}
                  value={edu.degree_and_field || ""}
                  onChange={(e) =>
                    updateEducation(
                      index,
                      "degree_and_field",
                      e.target.value,
                    )
                  }
                  className="input"
                  placeholder="e.g., Bachelor's in Computer Science"
                  data-field="education-degree"
                  data-field-type="education"
                  data-field-index={index}
                  data-linkedin-field="education-degree"
                  data-accepts="Bachelor's in [Field], Master's in [Field], PhD in [Field]"
                  aria-label={`Degree and field for education ${index + 1}`}
                />
              </div>

              <div className="form-group md:col-span-2">
                <label className="form-label">Graduation Date</label>
                <div
                  className="flex gap-2 max-w-md"
                  data-date-group="graduation-date"
                  data-field-index={index}
                >
                  <select
                    id={`education-${index}-month`}
                    value={eduDate.month}
                    onChange={(e) => {
                      updateEducationDate(
                        index,
                        "month",
                        e.target.value,
                      );
                    }}
                    className="input flex-1"
                    data-field="education-month"
                    data-field-type="education"
                    data-field-index={index}
                    data-date-type="month"
                    data-date-field="graduation"
                    data-linkedin-field="education-graduation-month"
                    data-accepts="01-12, Jan-Dec, January-December"
                    aria-label={`Graduation month for education ${index + 1}`}
                  >
                    <option value="">Select Month</option>
                    {monthOptions.map((month) => (
                      <option key={month.value} value={month.value}>
                        {month.label}
                      </option>
                    ))}
                  </select>
                  <select
                    id={`education-${index}-year`}
                    value={eduDate.year}
                    onChange={(e) => {
                      updateEducationDate(
                        index,
                        "year",
                        e.target.value,
                      );
                    }}
                    className="input flex-1"
                    data-field="education-year"
                    data-field-type="education"
                    data-field-index={index}
                    data-date-type="year"
                    data-date-field="graduation"
                    data-linkedin-field="education-graduation-year"
                    data-accepts="YYYY, 2000-2025"
                    aria-label={`Graduation year for education ${index + 1}`}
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

            <div className="form-group">
              <label
                className="form-label"
                htmlFor={`education-${index}-notes`}
              >
                Notes
              </label>
              <input
                type="text"
                id={`education-${index}-notes`}
                value={edu.notes || ""}
                onChange={(e) =>
                  updateEducation(index, "notes", e.target.value)
                }
                className="input"
                placeholder="GPA, honors, activities, relevant coursework..."
                data-field="education-notes"
                data-field-type="education"
                data-field-index={index}
                data-linkedin-field="education-notes"
                aria-label={`Notes for education ${index + 1}`}
              />
            </div>
          </fieldset>
        );
      })}
    </section>
  );
}
