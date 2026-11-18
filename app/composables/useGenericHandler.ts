/**
 * **Do not decompose if you want it to stay reactive**
 * @throws never, unless `{ throwOnError: true }`
 */
export const useGenericHandler = <CB extends (...args: never[]) => Promise<unknown>>(
  cb: CB,
  opts: {
    /** @default undefined */
    successSummary?: string;
    /** @default $t("ERROR") */
    errorSummary?: string | false;
    /** @default false */
    throwOnError?: boolean;
    /** @default undefined */
    onSuccess?: (result: Awaited<ReturnType<CB>>) => unknown | Promise<unknown>;
  } = {},
) => {
  const toast = useToast();
  const { t } = useI18n();
  opts.errorSummary ??= t("ERROR");
  const state = reactive({
    submitting: false,
    async submit(...args: Parameters<CB>): Promise<Awaited<ReturnType<CB>> | undefined> {
      if (state.submitting) return;
      state.submitting = true;
      try {
        const result = (await cb(...args)) as Awaited<ReturnType<CB>>;
        if (opts.successSummary)
          toast.add({
            type: "success",
            text: opts.successSummary,
            life: 3000,
          });
        if (opts.onSuccess) await opts.onSuccess(result);
        return result;
      } catch (error) {
        console.error(error);
        if (opts.errorSummary !== false)
          toast.add({
            type: "error",
            title: opts.errorSummary,
            text: error instanceof Error ? error.message : t("unknownError"),
          });
        if (opts.throwOnError) throw error;
      } finally {
        state.submitting = false;
      }
    },
  });
  return state;
};
