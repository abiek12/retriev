import { CheckCircle2, Circle } from "lucide-react";

type PasswordRequirementProps = {
  valid: boolean;
  children: React.ReactNode;
};

export const PasswordRequirements = ({
  valid,
  children,
}: PasswordRequirementProps) => {
  return (
    <div className="flex items-start gap-2 text-sm">
      {valid ? (
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
      ) : (
        <Circle className="mt-0.5 size-4 shrink-0" />
      )}

      <span className="min-w-0">{children}</span>
    </div>
  );
};
