import { Card, CardContent } from '@/components/ui/card';

type ConnectionBannerProps = {
  apiBaseUrl: string;
  errorMessage?: string | null;
};

export default function ConnectionBanner({ apiBaseUrl, errorMessage }: ConnectionBannerProps) {
  return (
    <Card className="mb-6 border-red-200 bg-red-50">
      <CardContent className="pt-6">
        <p className="text-red-800">
          ⚠️ Cannot connect to API. Ensure FastAPI backend is running on {apiBaseUrl}
        </p>
        {errorMessage ? (
          <p className="mt-2 text-sm text-red-700">Error: {errorMessage}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}
