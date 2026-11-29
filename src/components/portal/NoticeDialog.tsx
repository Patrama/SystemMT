import * as Dialog from "@radix-ui/react-dialog";
import { buttonClass } from "@/components/ui/button";
import { usePortalStore } from "@/lib/portal/store";

export function NoticeDialog() {
  const notice = usePortalStore((state) => state.notice);
  const dismissNotice = usePortalStore((state) => state.dismissNotice);

  return (
    <Dialog.Root open={notice !== null} onOpenChange={(open) => !open && dismissNotice()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-fg/40" />
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <Dialog.Content className="w-full max-w-md rounded-card border border-border bg-surface p-5 text-fg shadow-card">
            <Dialog.Title className="text-lg font-semibold leading-6">{notice?.title ?? ""}</Dialog.Title>
            <Dialog.Description className="mt-2 max-h-80 overflow-y-auto whitespace-pre-wrap text-sm leading-6 text-subtle">
              {notice?.body ?? ""}
            </Dialog.Description>
            <div className="mt-5 flex justify-end">
              <Dialog.Close className={buttonClass()} type="button">
                OK
              </Dialog.Close>
            </div>
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
