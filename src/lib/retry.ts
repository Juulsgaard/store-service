import {from, isObservable, Observable, of, retry, switchMap, throwError, timer} from "rxjs";
import {map} from "rxjs/operators";
import {isPromiseLike} from "@juulsgaard/ts-tools";

export function retryAction<TData>(
  action: () => TData | PromiseLike<TData> | Observable<TData>,
  retries: number[],
  isCritical: (error: any) => boolean,
  logRetry?: (attempt: number, nextDelay: number) => void
): () => Observable<TData> {
  return () => {
    return of(action).pipe(
      map(x => x()),
      switchMap(x => {
        if (isObservable(x)) return x;
        if (isPromiseLike(x)) return from(x);
        return of(x);
      }),
      retry({
        delay: (error: any, i: number) => {
          if (isCritical(error)) return throwError(() => error);
          const delay = retries[i];
          if (delay === undefined) return throwError(() => error);
          logRetry?.(i, delay);
          return timer(delay);
        }
      })
    );
  };
}
