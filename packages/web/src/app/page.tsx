import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <Card className="w-full max-w-md mx-4">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
            SlackLite
          </CardTitle>
          <CardDescription>
            Lightweight team chat for small teams
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Input 
              type="email" 
              placeholder="Enter your email" 
              className="w-full"
            />
          </div>
          <Button className="w-full" size="lg">
            Get Started
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Self-hosted • Open Source • Privacy-first
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
