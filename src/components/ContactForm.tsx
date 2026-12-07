// src/components/ContactForm.tsx
"use client";

import { useState } from "react"
import { Contact, ExperienceEntry, EducationEntry } from "@/lib/supabase"
import { createContact, updateContact } from "@/lib/contacts"
import { X, User, Mail, Phone, Building, Briefcase, Linkedin, FileText, Users, Save, MapPin } from "lucide-react"
import ContactJobLinks from "./ContactJobLinks"
import ResizableTextArea from "./ui/ResizableTextArea"
import MutualConnectionsEditor from "./contacts/MutualConnectionsEditor"
import ExperienceEditor from './contacts/ExperienceEditor'
import EducationEditor from './contacts/EducationEditor'

interface ContactFormProps {
  contact?: Contact | null;
  onSuccess: () => void;
  onCancel: () => void;
  allContacts?: Contact[];
}

export default function ContactForm({
  contact,
  onSuccess,
  onCancel,
  allContacts,
}: ContactFormProps) {
  const [formData, setFormData] = useState({
    name: contact?.name || "",
    email: contact?.email || "",
    phone: contact?.phone || "",
    current_location: contact?.current_location || "",
    company: contact?.company || "",
    job_title: contact?.job_title || "",
    linkedin_url: contact?.linkedin_url || "",
    notes: contact?.notes || "",
  });

  const [experience, setExperience] = useState<ExperienceEntry[]>(
    contact?.experience || [],
  );

  const [education, setEducation] = useState<EducationEntry[]>(
    contact?.education || [],
  );

  const [mutualConnections, setMutualConnections] = useState<string[]>(
    contact?.mutual_connections || [],
  );

  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Filter out empty experience and education entries before saving
      const filteredExperience = experience.filter(
        (exp) =>
          exp.company.trim() ||
          exp.title.trim() ||
          exp.description?.trim() ||
          exp.start_date ||
          exp.end_date,
      );

      const filteredEducation = education.filter(
        (edu) =>
          edu.institution.trim() ||
          edu.degree_and_field.trim() ||
          edu.notes?.trim() ||
          edu.year,
      );

      const contactData = {
        ...formData,
        experience: filteredExperience,
        education: filteredEducation,
        mutual_connections: mutualConnections,
      };

      let result;
      if (contact) {
        result = await updateContact(contact.id, contactData);
      } else {
        result = await createContact(contactData);
      }

      if (result) {
        onSuccess();
      } else {
        alert("Failed to save contact. Please check the console for details.");
      }
    } catch (error) {
      console.error("Error in form submission:", error);
      alert("An error occurred while saving the contact.");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;

    // Special handling for LinkedIn URL field
    if (name === 'linkedin_url' && value.trim()) {
      // Add https:// prefix if the URL doesn't already have a protocol
      const trimmedValue = value.trim();
      if (!trimmedValue.match(/^https?:\/\//i)) {
        setFormData({
          ...formData,
          [name]: `https://${trimmedValue}`,
        });
        return;
      }
    }

    setFormData({
      ...formData,
      [name]: value,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 pointer-events-none"
    >
      {/* Backdrop - subtle, semi-transparent */}
      <div
        className="absolute inset-0 bg-black/20 pointer-events-auto"
        onClick={onCancel}
      />

      {/* Slide-in Panel */}
      <div className="fixed top-0 right-0 h-full w-full md:w-[700px] lg:w-[800px] bg-white shadow-2xl pointer-events-auto transform transition-transform duration-300 ease-out animate-slide-in-right overflow-hidden flex flex-col">
        {/* Header - Fixed at top */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-700 px-4 py-3 text-white flex-shrink-0 border-b-2 border-slate-600">
          <div className="flex flex-col space-y-3">
            {/* Top row - Title and Close button */}
            <div className="flex justify-between items-start">
              <div className="flex items-center space-x-2 flex-1 min-w-0">
                <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-bold truncate">
                    {contact ? "Edit Contact" : "New Professional Contact"}
                  </h2>
                  <p className="text-blue-100 text-xs truncate">
                    {contact
                      ? "Update contact information"
                      : "Add someone to your professional network"}
                  </p>
                </div>
              </div>
              <button
                onClick={onCancel}
                className="p-1.5 text-white/80 hover:text-white hover:bg-white/20 rounded-lg transition-all duration-200 flex-shrink-0 ml-2"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Bottom row - Action buttons */}
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={onCancel}
                className="px-3 py-2 text-sm text-white/80 hover:text-white hover:bg-white/20 rounded-lg transition-all duration-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="contact-form"
                disabled={loading}
                className="flex-1 px-3 py-2 text-sm bg-gradient-to-r from-indigo-500 to-violet-500 hover:from-indigo-600 hover:to-violet-600 text-white rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2 shadow-sm hover:shadow-md"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>{contact ? "Update Contact" : "Save Contact"}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Form Content - Scrollable */}
        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
          {/*
            AUTOMATION HELPER: This is the main contact entry form
            Field mapping:
            - Basic info: name, email, phone, location, linkedin_url, company, job_title
            - Experience: Multiple entries with company, title, start_date, end_date, is_current, description
            - Education: Multiple entries with institution, degree_and_field, year, notes
            - Mutual connections: Array of names
            - Notes: Free text field
          */}
          <form
            id="contact-form"
            onSubmit={handleSubmit}
            className="space-y-8"
            role="form"
            aria-label="Contact information form"
          >
            {/* Basic Information - COMET SECTION: Personal Information */}
            <section
              className="space-y-6"
              data-form-section="personal-info"
              data-linkedin-section="basic-info"
            >
              <div className="flex items-center space-x-2 text-slate-700 border-b border-slate-200 pb-2">
                <User className="w-5 h-5" />
                <h3 className="font-semibold">Personal Information</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="form-group">
                  <label
                    className="form-label flex items-center space-x-2"
                    htmlFor="contact-name"
                  >
                    <User className="w-4 h-4 text-slate-500" />
                    <span>Full Name *</span>
                  </label>
                  <input
                    type="text"
                    id="contact-name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    className="input"
                    placeholder="e.g., John Smith"
                    data-field="name"
                    data-linkedin-field="full-name"
                    data-accepts="First Last, First Middle Last"
                    aria-label="Contact's full name"
                  />
                </div>

                <div className="form-group">
                  <label
                    className="form-label flex items-center space-x-2"
                    htmlFor="contact-email"
                  >
                    <Mail className="w-4 h-4 text-slate-500" />
                    <span>Email Address</span>
                  </label>
                  <input
                    type="email"
                    id="contact-email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className="input"
                    placeholder="john@company.com"
                    data-field="email"
                    data-linkedin-field="email"
                    data-accepts="user@domain.com"
                    aria-label="Contact's email address"
                  />
                </div>

                <div className="form-group">
                  <label
                    className="form-label flex items-center space-x-2"
                    htmlFor="contact-phone"
                  >
                    <Phone className="w-4 h-4 text-slate-500" />
                    <span>Phone Number</span>
                  </label>
                  <input
                    type="tel"
                    id="contact-phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    className="input"
                    placeholder="+1 (555) 123-4567"
                    data-field="phone"
                    data-linkedin-field="phone"
                    data-accepts="+1 (555) 123-4567, 555-123-4567, 5551234567"
                    aria-label="Contact's phone number"
                  />
                </div>

                <div className="form-group">
                  <label
                    className="form-label flex items-center space-x-2"
                    htmlFor="contact-location"
                  >
                    <MapPin className="w-4 h-4 text-slate-500" />
                    <span>Current Location</span>
                  </label>
                  <input
                    type="text"
                    id="contact-location"
                    name="current_location"
                    value={formData.current_location}
                    onChange={handleChange}
                    className="input"
                    placeholder="e.g., San Francisco, CA"
                    data-field="current_location"
                    data-linkedin-field="location"
                    data-accepts="City, State, City State, City, Country"
                    aria-label="Contact's current location"
                  />
                </div>

                <div className="form-group">
                  <label
                    className="form-label flex items-center space-x-2"
                    htmlFor="contact-linkedin"
                  >
                    <Linkedin className="w-4 h-4 text-slate-500" />
                    <span>LinkedIn Profile</span>
                  </label>
                  <input
                    type="url"
                    id="contact-linkedin"
                    name="linkedin_url"
                    value={formData.linkedin_url}
                    onChange={handleChange}
                    className="input"
                    placeholder="https://linkedin.com/in/johnsmith"
                    data-field="linkedin_url"
                    data-linkedin-field="profile-url"
                    data-accepts="https://linkedin.com/in/username, linkedin.com/in/username"
                    aria-label="Contact's LinkedIn profile URL"
                  />
                </div>
              </div>
            </section>

            {/* Professional Information - COMET SECTION: Current Role Information */}
            <section
              className="space-y-6"
              data-form-section="current-role"
              data-linkedin-section="current-position"
            >
              <div className="flex items-center space-x-2 text-slate-700 border-b border-slate-200 pb-2">
                <Building className="w-5 h-5" />
                <h3 className="font-semibold">Current Role</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="form-group">
                  <label
                    className="form-label flex items-center space-x-2"
                    htmlFor="contact-company"
                  >
                    <Building className="w-4 h-4 text-slate-500" />
                    <span>Company</span>
                  </label>
                  <input
                    type="text"
                    id="contact-company"
                    name="company"
                    value={formData.company}
                    onChange={handleChange}
                    className="input"
                    placeholder="e.g., Google, Microsoft, Acme Corp"
                    data-field="company"
                    data-linkedin-field="current-company"
                    data-accepts="Company Name, Company Inc."
                    aria-label="Contact's current company"
                  />
                </div>

                <div className="form-group">
                  <label
                    className="form-label flex items-center space-x-2"
                    htmlFor="contact-job-title"
                  >
                    <Briefcase className="w-4 h-4 text-slate-500" />
                    <span>Job Title</span>
                  </label>
                  <input
                    type="text"
                    id="contact-job-title"
                    name="job_title"
                    value={formData.job_title}
                    onChange={handleChange}
                    className="input"
                    placeholder="e.g., Senior Software Engineer"
                    data-field="job_title"
                    data-linkedin-field="current-job-title"
                    data-accepts="Job Title, Position Title"
                    aria-label="Contact's current job title"
                  />
                </div>
              </div>
            </section>

            <ExperienceEditor value={experience} setValue={setExperience} />

            <EducationEditor value={education} setValue={setEducation} />

            <MutualConnectionsEditor
              value={mutualConnections}
              onChange={setMutualConnections}
              contactName={contact?.name}
              allContacts={allContacts}
            />

            {/* Notes - COMET SECTION: Notes and Additional Information */}
            <section
              className="space-y-4"
              data-form-section="notes"
              data-linkedin-section="additional-info"
            >
              <div className="flex items-center space-x-2 text-slate-700 border-b border-slate-200 pb-2">
                <FileText className="w-5 h-5" />
                <h3 className="font-semibold">Additional Information</h3>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="contact-notes">
                  Notes & Context
                </label>
                <ResizableTextArea
                  id="contact-notes"
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                  placeholder="Add context about how you met, shared connections, conversation topics, or other relevant details..."
                  minHeight={120}
                  maxHeight={400}
                />
                <p className="form-help">
                  Include meeting context, conversation highlights, or other
                  important notes
                </p>
              </div>
            </section>

            {/* Job Links Section - Only show when editing existing contact - COMET SECTION: Job Links (Edit Mode Only) */}
            {contact && (
              <section
                className="space-y-4"
                data-form-section="job-links"
                data-linkedin-section="job-associations"
              >
                <div className="flex items-center space-x-2 text-slate-700 border-b border-slate-200 pb-2">
                  <Briefcase className="w-5 h-5" />
                  <h3 className="font-semibold">Associated Job Applications</h3>
                </div>

                <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                  {/* NOTE: `allowRemove` / `onLinksChanged` were passed here but
                      ContactJobLinks never implemented either prop, so they were
                      silently discarded. Removed to keep the call site honest —
                      re-add once the component supports unlinking. */}
                  <ContactJobLinks
                    contactId={contact.id}
                  />
                </div>
              </section>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
