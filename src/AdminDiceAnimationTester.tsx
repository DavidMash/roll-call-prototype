import { Button, Container, Stack, Text, Title } from '@mantine/core';
import { useEffect, useState } from 'react';
import DiceAnimationTester from './DiceAnimationTester';
import { lookupAccountSession, signInWithGoogle, type AccountSessionResponse } from './cloud/cloudApi';

export default function AdminDiceAnimationTester() {
  const [session, setSession] = useState<AccountSessionResponse | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void lookupAccountSession(controller.signal).then(setSession).catch(error => {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setFailed(true);
    });
    return () => controller.abort();
  }, []);

  if (session?.admin === true) return <DiceAnimationTester />;

  return <Container size="sm" py="xl">
    <Stack align="flex-start">
      <Title order={1}>{session === null && !failed ? 'Checking access…' : 'Dice Animation Tester'}</Title>
      {(failed || session?.configured === false) && <Text>The account service is unavailable.</Text>}
      {session?.configured === true && !session.user && <>
        <Text>Sign in with an administrator account to use the Dice Animation Tester.</Text>
        <Button onClick={() => { void signInWithGoogle(); }}>SIGN IN WITH GOOGLE</Button>
      </>}
      {session?.user && <Text>This account cannot access the Dice Animation Tester.</Text>}
      {(session !== null || failed) && <Button component="a" href="/" variant="default">BACK TO HOME</Button>}
    </Stack>
  </Container>;
}
