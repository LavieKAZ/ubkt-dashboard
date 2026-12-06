
(() => {
  const snapshots = new Map();
  const get = id => document.getElementById(id);
  const fields = id => [...(get(id)?.querySelectorAll("input:not([type=hidden]),textarea,select") || [])]
    .filter(el => !el.disabled && !el.readOnly);
  const value = el => el.type === "checkbox" || el.type === "radio" ? el.checked : el.value;
  const snapshot = id => JSON.stringify(fields(id).map(value));
  const message = "Chưa lưu được. Nội dung vẫn còn trong cửa sổ này. Kiểm tra kết nối rồi thử lại.";
  function clear(id) { get(id)?.querySelector(".ux-save-error")?.remove(); }
  window.uxDraft = {
    capture(id) { snapshots.set(id, snapshot(id)); clear(id); },
    close(id, discard, close) {
      if (discard || !snapshots.has(id) || snapshots.get(id) === snapshot(id)) {
        snapshots.delete(id);
        clear(id);
        return true;
      }
      if (document.querySelector(".ux-discard-dialog[open]")) return false;
      const dialog = document.createElement("dialog");
      dialog.className = "ux-discard-dialog";
      dialog.setAttribute("aria-labelledby", "uxDiscardText");
      dialog.innerHTML = '<form method="dialog"><p id="uxDiscardText">Nội dung đang nhập chưa được lưu. Tiếp tục nhập hay bỏ nội dung?</p><div><button class="btn btn-primary" value="keep" autofocus>Tiếp tục nhập</button><button class="btn btn-ghost" value="discard">Bỏ nội dung</button></div></form>';
      document.body.append(dialog);
      dialog.addEventListener("close", () => {
        const discard = dialog.returnValue === "discard";
        dialog.remove();
        if (discard) close(true);
      }, { once: true });
      dialog.addEventListener("keydown", event => event.stopPropagation());
      dialog.showModal();
      return false;
    },
    failure(id, retry, error) {
      if (error) console.warn("Không lưu được biểu mẫu", error);
      clear(id);
      const modal = get(id);
      if (!modal?.classList.contains("open")) return;
      const notice = document.createElement("div");
      notice.className = "ux-save-error";
      notice.innerHTML = '<p role="alert">'+message+'</p><button type="button" class="btn btn-ghost">Thử lại</button> <button type="button" class="btn btn-ghost">Sao chép nội dung</button>';
      const [again, copy] = notice.querySelectorAll("button");
      again.onclick = () => { notice.remove(); retry(); };
      copy.onclick = async () => {
        const text = fields(id).filter(el => el.type !== "file").map(value).join("\n");
        try { await navigator.clipboard.writeText(text); copy.textContent = "Đã sao chép"; }
        catch { copy.textContent = "Chưa sao chép được"; }
      };
      const host = modal.querySelector(".task-social-composer, .tap-review-body, .modal-card") || modal;
      host.prepend(notice);
      notice.scrollIntoView({block:"nearest"});
    }
  };
})();
