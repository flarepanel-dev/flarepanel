const BLACKLISTED_PROPS = ['class'];

export function filterProps(props: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(props).filter(([key]) => !BLACKLISTED_PROPS.includes(key))
  );
}

// `<` is escaped so a value containing `</script>` cannot end the inline script.
export function toScriptJson(value: unknown) {
  return (JSON.stringify(value) ?? 'undefined').replace(/</g, '\\u003c');
}
