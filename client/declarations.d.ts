declare module 'expo-router' {
  export const router: any;
  export function useLocalSearchParams<T = any>(): T;
  export function usePathname(): string;
  export const Stack: any;
  export const Tabs: any;
  export const Redirect: any;
  export const ExpoRoot: any;
  export const Link: any;
  export const ErrorBoundary: any;
}

declare module 'expo-router/html' {
  export const ScrollViewStyleReset: any;
  export const ScrollView: any;
}
