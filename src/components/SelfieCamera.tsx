"use client";
import { useRef } from "react";
import { Button } from "@/components/ui/Button";
import { Camera } from "lucide-react";

interface SelfieCameraProps {
  onCapture: (file: File) => void;
  uploading: boolean;
}

export function SelfieCamera({ onCapture, uploading }: SelfieCameraProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onCapture(file);
    // Reset input so same file can be re-selected
    e.target.value = "";
  };

  return (
    <div className="text-center">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="user"
        onChange={handleFileChange}
        className="hidden"
        aria-label="Take a selfie"
      />
      <Button
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className="flex w-full items-center justify-center gap-2"
      >
        {uploading ? (
          "Uploading..."
        ) : (
          <>
            <Camera size={18} aria-hidden /> Take today&apos;s photo
          </>
        )}
      </Button>
    </div>
  );
}
