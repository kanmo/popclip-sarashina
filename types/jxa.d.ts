// osascript resolves Objective-C classes, constants and selectors at runtime.
declare const ObjC: { import(framework: string): void };
declare const $: ((value: string) => any) & Record<string, any>;
