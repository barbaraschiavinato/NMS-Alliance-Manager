// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MissionTextForm } from "@/components/modals/mission-text-form";
import { makeMission, renderPage, t } from "./helpers";

describe("MissionTextForm", () => {
  it("starts with empty notes on a mission without them", () => {
    renderPage(<MissionTextForm mission={makeMission({ notes: undefined })} onClose={vi.fn()} onSave={vi.fn()} />);
    expect(screen.getByRole("textbox", { name: t("missions.mission_notes") })).toHaveValue("");
  });

  it("starts from the stored texts and reports a failure that is not an Error", async () => {
    const onSave = vi.fn().mockRejectedValue("offline");
    const onClose = vi.fn();
    const mission = makeMission({ title: "Mine", notes: "Bring fuel" });
    const { user } = renderPage(<MissionTextForm mission={mission} onClose={onClose} onSave={onSave} />);

    expect(screen.getByDisplayValue("Bring fuel")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: t("common.save_changes") }));

    expect(await screen.findByText(t("errors.save_failed"))).toBeInTheDocument();
    expect(onSave).toHaveBeenCalledWith({
      title: "Mine",
      description: mission.description,
      system: mission.system,
      notes: "Bring fuel",
    });
    expect(onClose).not.toHaveBeenCalled();
  });
});
