import { closeMainWindow } from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { openResurfURL } from "./lib/resurf";

export default async function OpenInbox() {
  try {
    await closeMainWindow();
    await openResurfURL("resurf://inbox", { background: false });
  } catch (error) {
    await showFailureToast(error, { title: "Couldn't open Resurf" });
  }
}
