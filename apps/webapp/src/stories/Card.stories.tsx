import type { Meta, StoryObj } from '@storybook/react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '../components/ui/card.js';
import { Button } from '../components/ui/button.js';

const meta: Meta<typeof Card> = {
  title: 'UI/Card',
  component: Card,
  tags: ['autodocs'],
};
export default meta;

type Story = StoryObj<typeof Card>;

export const Basic: Story = {
  render: () => (
    <Card className="w-80">
      <CardHeader>
        <CardTitle>Hof Sonnenschein</CardTitle>
        <CardDescription>Bio aus Demmin seit 1987</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground">Kartoffeln, Tomaten, Eier — alles aus eigenem Anbau.</p>
      </CardContent>
      <CardFooter>
        <Button>Details ansehen</Button>
      </CardFooter>
    </Card>
  ),
};

export const Minimal: Story = {
  render: () => (
    <Card className="w-80">
      <CardContent className="pt-6">
        <p>Minimal Card without Header/Footer.</p>
      </CardContent>
    </Card>
  ),
};
