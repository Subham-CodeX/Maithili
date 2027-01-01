import {
  useState,
  useEffect,
  useCallback,
} from "react";

const useCountdown = (
  initialSeconds = 0
) => {
  const [deadline, setDeadline] =
    useState(
      () =>
        Date.now() +
        initialSeconds * 1000
    );

  const [seconds, setSeconds] =
    useState(initialSeconds);

  useEffect(() => {
    const update = () => {
      setSeconds(
        Math.max(
          0,

          Math.ceil(
            (deadline - Date.now()) / 1000
          )
        )
      );
    };

    const interval = setInterval(
      update,
      250
    );

    return () =>
      clearInterval(interval);
  }, [deadline]);

  const start = useCallback(
    (duration = 60) => {
      const safeDuration = Math.max(
        0,
        Number(duration) || 0
      );

      setSeconds(safeDuration);

      setDeadline(
        Date.now() +
        safeDuration * 1000
      );
    },
    []
  );

  return {
    seconds,

    isRunning: seconds > 0,

    start,
  };
};

export default useCountdown;