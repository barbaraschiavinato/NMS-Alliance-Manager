import { useState, type SubmitEvent } from "react";
import { AlertIcon, CloseIcon, SubmitIcon } from "@/components/shared/icons";
import { useLocale } from "@/components/providers/locale-provider";
import type { Mission, MissionTextUpdate } from "@/lib/missions/missions";

// The edit dialog of a mission's assignee: only the texts. Moderators and admins use MissionForm.
export function MissionTextForm({
  mission,
  onClose,
  onSave,
}: Readonly<{
  mission: Mission;
  onClose: () => void;
  onSave: (input: MissionTextUpdate) => Promise<void>;
}>) {
  const { t } = useLocale();
  const [form, setForm] = useState<MissionTextUpdate>({
    title: mission.title,
    description: mission.description,
    system: mission.system,
    notes: mission.notes ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const update = (key: keyof MissionTextUpdate, value: string) => setForm((current) => ({ ...current, [key]: value }));

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onSave(form);
      onClose();
    } catch (error_) {
      setError(error_ instanceof Error ? error_.message : t("errors.save_failed"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="dialog-backdrop">
      <dialog aria-labelledby="dialog-title" aria-modal="true" className="mission-dialog" open>
        <div className="dialog-heading">
          <div>
            <h2 id="dialog-title">{t("missions.edit_mission")}</h2>
          </div>
          <button aria-label={t("common.close")} className="icon-button" onClick={onClose} type="button">
            <CloseIcon size={18} />
          </button>
        </div>
        <form onSubmit={submit}>
          <label className="field full-field">
            <span>{t("missions.mission_name")}</span>
            <input
              autoFocus
              maxLength={120}
              onChange={(event) => update("title", event.target.value)}
              required
              value={form.title}
            />
          </label>
          <label className="field full-field">
            <span>{t("common.objective")}</span>
            <textarea
              onChange={(event) => update("description", event.target.value)}
              placeholder={t("common.details_and_completion_criteria")}
              rows={3}
              value={form.description}
            />
          </label>
          <label className="field full-field">
            <span>
              {t("system.system_sector_name")} <small>{t("common.optional")}</small>
            </span>
            <input
              onChange={(event) => update("system", event.target.value)}
              placeholder={t("common.a_label_to_identify_it")}
              value={form.system}
            />
          </label>
          <label className="field full-field">
            <span>
              {t("missions.mission_notes")} <small>{t("missions.optional_max_1000_characters")}</small>
            </span>
            <textarea
              aria-label={t("missions.mission_notes")}
              maxLength={1000}
              onChange={(event) => update("notes", event.target.value)}
              rows={3}
              value={form.notes}
            />
          </label>
          {error && (
            <p className="form-error">
              <AlertIcon size={15} />
              {t(error)}
            </p>
          )}
          <div className="dialog-actions">
            <span className="action-spacer" />
            <button className="quiet-button" onClick={onClose} type="button">
              {t("common.cancel")}
            </button>
            <button className="primary-button" disabled={saving} type="submit">
              {t(saving ? "common.saving" : "common.save_changes")}
              <SubmitIcon size={15} />
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
