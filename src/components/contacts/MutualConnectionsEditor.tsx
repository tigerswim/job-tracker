"use client";

import { useState, useCallback, useEffect } from "react";
import { Contact } from "@/lib/supabase";
import { Network, Plus, User, X } from "lucide-react";

interface MutualConnectionsEditorProps {
  value: string[];
  onChange: (next: string[]) => void;
  /** The contact being edited, so it is never suggested as its own connection. */
  contactName?: string;
  allContacts?: Contact[];
}

/** Mutual-connections list with comma batch entry and name suggestions from allContacts. */
export default function MutualConnectionsEditor({
  value,
  onChange,
  contactName,
  allContacts,
}: MutualConnectionsEditorProps) {
  const [newConnectionName, setNewConnectionName] = useState("");

  const [connectionSuggestions, setConnectionSuggestions] = useState<string[]>(
    [],
  );
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);


  // Auto-suggestion functions
  const updateConnectionSuggestions = useCallback(
    (input: string) => {
      if (!input.trim() || input.length < 2) {
        setConnectionSuggestions([]);
        setShowSuggestions(false);
        return;
      }

      // Handle comma-separated input - get suggestions for the last name being typed
      let searchTerm = input.trim();
      if (input.includes(",")) {
        const names = input.split(",");
        searchTerm = names[names.length - 1].trim();

        // If the last part is too short, don't show suggestions
        if (searchTerm.length < 2) {
          setConnectionSuggestions([]);
          setShowSuggestions(false);
          return;
        }
      }

      const inputLower = searchTerm.toLowerCase();

      // Filter out the current contact and already added connections
      const currentContactName = contactName?.toLowerCase();
      const existingConnections = value.map((name) =>
        name.toLowerCase(),
      );

      // Also filter out names already in the current input (for batch entry)
      const namesInInput = input.includes(",")
        ? input
            .split(",")
            .map((name) => name.trim().toLowerCase())
            .filter((name) => name)
        : [];

      const suggestions = (allContacts ?? [])
        .map((c) => c.name)
        .filter((name) => {
          const nameLower = name.toLowerCase();
          return (
            nameLower.includes(inputLower) &&
            nameLower !== currentContactName &&
            !existingConnections.includes(nameLower) &&
            !namesInInput.includes(nameLower)
          );
        })
        .slice(0, 5); // Limit to 5 suggestions

      setConnectionSuggestions(suggestions);
      setShowSuggestions(suggestions.length > 0);
      setSelectedSuggestionIndex(-1); // Reset selection when suggestions change
    },
    [allContacts, contactName, value],
  );

  const selectSuggestion = useCallback(
    (suggestion: string) => {
      // Handle batch entry - replace the last name being typed with the suggestion
      if (newConnectionName.includes(",")) {
        const names = newConnectionName.split(",");
        names[names.length - 1] = suggestion;
        setNewConnectionName(names.join(", ").trim());
      } else {
        setNewConnectionName(suggestion);
      }
      setShowSuggestions(false);
      setConnectionSuggestions([]);
      setSelectedSuggestionIndex(-1);
    },
    [newConnectionName],
  );

  const handleConnectionInputChange = useCallback(
    (value: string) => {
      setNewConnectionName(value);
      updateConnectionSuggestions(value);
    },
    [updateConnectionSuggestions],
  );

  // Add effect to clear suggestions when value change
  useEffect(() => {
    if (newConnectionName.length >= 2) {
      updateConnectionSuggestions(newConnectionName);
    }
  }, [value, newConnectionName, updateConnectionSuggestions]);

  // Mutual connections handlers
  const addMutualConnection = () => {
    const inputValue = newConnectionName.trim();

    // Check if input contains commas (batch entry)
    if (inputValue.includes(",")) {
      const names = inputValue
        .split(",")
        .map((name) => name.trim())
        .filter((name) => name && !value.includes(name));

      if (names.length > 0) {
        onChange([...value, ...names]);
        setNewConnectionName("");
        setShowSuggestions(false);
        setConnectionSuggestions([]);
      }
    } else if (inputValue && !value.includes(inputValue)) {
      onChange([...value, inputValue]);
      setNewConnectionName("");
      setShowSuggestions(false);
      setConnectionSuggestions([]);
    }
  };

  const handleConnectionKeyDown = (e: React.KeyboardEvent) => {
    if (!showSuggestions || connectionSuggestions.length === 0) {
      if (e.key === "Enter") {
        e.preventDefault();
        addMutualConnection();
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setSelectedSuggestionIndex((prev) =>
          prev < connectionSuggestions.length - 1 ? prev + 1 : 0,
        );
        break;

      case "ArrowUp":
        e.preventDefault();
        setSelectedSuggestionIndex((prev) =>
          prev > 0 ? prev - 1 : connectionSuggestions.length - 1,
        );
        break;

      case "Enter":
        e.preventDefault();
        if (
          selectedSuggestionIndex >= 0 &&
          selectedSuggestionIndex < connectionSuggestions.length
        ) {
          selectSuggestion(connectionSuggestions[selectedSuggestionIndex]);
        } else if (connectionSuggestions.length > 0) {
          selectSuggestion(connectionSuggestions[0]);
        } else {
          addMutualConnection();
        }
        break;

      case "Escape":
        e.preventDefault();
        setShowSuggestions(false);
        setConnectionSuggestions([]);
        setSelectedSuggestionIndex(-1);
        break;
    }
  };

  const removeMutualConnection = (name: string) => {
    onChange(value.filter((conn) => conn !== name));
  };

  // Network Information - COMET SECTION: Mutual Connections - Array of names
  return (
    <section
      className="space-y-6"
      data-form-section="mutual-connections"
      data-linkedin-section="mutual-connections"
    >
      <div className="flex items-center space-x-2 text-slate-700 border-b border-slate-200 pb-2">
        <Network className="w-5 h-5" />
        <h3 className="font-semibold">Mutual Connections</h3>
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="mutual-connection-input">
          Add Mutual Connection
        </label>
        <div
          className="relative"
          data-section="mutual-connections"
          data-linkedin-section="mutual-connections"
        >
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                id="mutual-connection-input"
                value={newConnectionName}
                onChange={(e) =>
                  handleConnectionInputChange(e.target.value)
                }
                onKeyDown={handleConnectionKeyDown}
                onBlur={() => {
                  // Delay hiding suggestions to allow click events
                  setTimeout(() => {
                    setShowSuggestions(false);
                    setSelectedSuggestionIndex(-1);
                  }, 200);
                }}
                onFocus={() => {
                  if (newConnectionName.length >= 2) {
                    updateConnectionSuggestions(newConnectionName);
                  }
                }}
                className="input w-full"
                placeholder="Enter names (use commas for multiple: John Smith, Jane Doe, Bob Wilson)"
                data-field="mutual-connection-input"
                data-linkedin-field="mutual-connections"
                data-accepts="First Last, Name1, Name2, Name3"
                aria-label="Enter mutual connection names"
              />

              {/* Auto-suggestions dropdown */}
              {showSuggestions && connectionSuggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 z-10 bg-white border border-slate-200 rounded-lg shadow-lg mt-1 max-h-40 overflow-y-auto">
                  {connectionSuggestions.map((suggestion, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => selectSuggestion(suggestion)}
                      className={`w-full text-left px-3 py-2 text-sm transition-colors border-b border-slate-100 last:border-b-0 flex items-center space-x-2 ${
                        index === selectedSuggestionIndex
                          ? "bg-blue-100 text-blue-800"
                          : "hover:bg-blue-50 hover:text-blue-700"
                      }`}
                    >
                      <User className="w-3 h-3 text-slate-400" />
                      <span>{suggestion}</span>
                      <span className="ml-auto text-xs text-slate-400">
                        existing contact
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={addMutualConnection}
              className="btn-secondary flex items-center space-x-1"
              data-action="add-mutual-connection"
              aria-label="Add mutual connection to list"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          </div>

          {newConnectionName.length >= 2 &&
            connectionSuggestions.length === 0 &&
            !newConnectionName.includes(",") && (
              <p className="text-xs text-slate-500 mt-1">
                No existing contacts found. Press Enter or click Add to
                create new connection.
              </p>
            )}

          {newConnectionName.includes(",") && (
            <p className="text-xs text-blue-600 mt-1">
              💡 Multiple names detected - will add{" "}
              {
                newConnectionName.split(",").filter((n) => n.trim())
                  .length
              }{" "}
              connections
            </p>
          )}
        </div>
      </div>

      {value.length > 0 && (
        <div className="space-y-2">
          <p className="form-label">Connected through:</p>
          <div
            className="flex flex-wrap gap-2"
            data-section="mutual-connections-list"
            data-linkedin-section="mutual-connections-display"
          >
            {value.map((connection, index) => (
              <span
                key={index}
                className="inline-flex items-center gap-1 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-sm border border-blue-200"
                data-connection-index={index}
                data-connection-name={connection}
              >
                {connection}
                <button
                  type="button"
                  onClick={() => removeMutualConnection(connection)}
                  className="hover:bg-blue-200 rounded-full p-0.5 transition-colors"
                  aria-label={`Remove ${connection} from mutual connections`}
                  data-action="remove-mutual-connection"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
