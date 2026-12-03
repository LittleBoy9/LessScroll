import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button, Icon, IconButton, ProgressBar, Screen, Text, TextField } from '@/components/ui';
import { useReading, type Book } from '@/features/reading/store';
import { colors, radii, spacing } from '@/theme';

const PAGE_GOAL = 3;

/** Reading session on paper: the screen steps back so the book can take over. */
export default function ReadScreen() {
  const book = useReading((s) => s.book);
  const [editing, setEditing] = useState(false);

  return (
    <Screen tone="paper" scroll edges={['top', 'bottom']}>
      {book && !editing ? (
        <Session book={book} onChangeBook={() => setEditing(true)} />
      ) : (
        <BookForm initial={book} onDone={() => setEditing(false)} />
      )}
    </Screen>
  );
}

function formatTime(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function Session({ book, onChangeBook }: { book: Book; onChangeBook: () => void }) {
  const logSession = useReading((s) => s.logSession);
  const [pages, setPages] = useState(0);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const page = Math.min(book.totalPages, book.currentPage + pages);
  const goalDone = pages >= PAGE_GOAL;

  const finish = () => {
    logSession(pages, seconds);
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <>
      <View style={styles.header}>
        <IconButton icon="close" tone="paper" accessibilityLabel="Finish reading" onPress={finish} />
        <View style={styles.flex}>
          <Text variant="readingTitle" color="ink" numberOfLines={1}>
            {book.title}
          </Text>
          <Text variant="caption" color="inkMuted">
            {book.author ? `${book.author} · ` : ''}page {page} of {book.totalPages}
          </Text>
        </View>
        <View style={styles.timer} accessible accessibilityLabel={`Reading for ${formatTime(seconds)}`}>
          <Icon name="clock" size={14} color="paper" strokeWidth={2.4} />
          <Text variant="label" color="paper" style={styles.timerText}>
            {formatTime(seconds)}
          </Text>
        </View>
      </View>

      <View style={styles.body}>
        <Text variant="overline" color="inkMuted">
          Now reading
        </Text>
        <Text variant="reading" color="ink" style={styles.prompt}>
          Put the phone down and read. Tap the button each time you turn a page.
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Page turned. Now on page ${page + 1}`}
          onPress={() => setPages((p) => (book.currentPage + p < book.totalPages ? p + 1 : p))}
          style={({ pressed }) => [styles.pageButton, pressed && styles.pressed]}>
          <Text variant="display" color="ink" style={styles.pageNumber}>
            {page}
          </Text>
          <Text variant="label" color="inkMuted">
            Tap when you turn the page
          </Text>
        </Pressable>
      </View>

      <View style={styles.goal}>
        <View style={styles.goalTop}>
          <Text variant="label" color="ink">
            {goalDone ? `Goal done: ${pages} pages` : `${pages} of ${PAGE_GOAL} pages`}
          </Text>
          <Text variant="caption" color="inkMuted">
            instead of reels
          </Text>
        </View>
        <ProgressBar progress={pages / PAGE_GOAL} color="ember" trackColor="paperDeep" />
        <Button label={pages > 0 ? `Finish · log ${pages} ${pages === 1 ? 'page' : 'pages'}` : 'Finish'} variant="ink" onPress={finish} />
        <Button label="Change book" variant="inkGhost" size="sm" onPress={onChangeBook} />
      </View>
    </>
  );
}

function BookForm({ initial, onDone }: { initial: Book | null; onDone: () => void }) {
  const setBook = useReading((s) => s.setBook);
  const [title, setTitle] = useState(initial?.title ?? '');
  const [author, setAuthor] = useState(initial?.author ?? '');
  const [total, setTotal] = useState(initial ? String(initial.totalPages) : '');
  const [current, setCurrent] = useState(initial ? String(initial.currentPage) : '1');

  const totalPages = parseInt(total, 10);
  const currentPage = parseInt(current, 10);
  const valid =
    title.trim().length > 0 &&
    Number.isFinite(totalPages) &&
    totalPages > 0 &&
    Number.isFinite(currentPage) &&
    currentPage >= 1 &&
    currentPage <= totalPages;

  const save = () => {
    if (!valid) return;
    setBook({ title: title.trim(), author: author.trim(), totalPages, currentPage });
    onDone();
  };

  return (
    <>
      <View style={styles.header}>
        <IconButton
          icon="close"
          tone="paper"
          accessibilityLabel="Close"
          onPress={() => (initial ? onDone() : router.back())}
        />
      </View>
      <Text variant="title" color="ink" style={styles.formTitle}>
        {initial ? 'Change your book' : 'What are you reading?'}
      </Text>
      <Text color="inkMuted">
        A paper book or an e-book. LessScroll only keeps track of pages, so the pause card can pick up where you left off.
      </Text>
      <View style={styles.form}>
        <TextField tone="paper" label="Title" value={title} onChangeText={setTitle} placeholder="e.g. Meditations" />
        <TextField tone="paper" label="Author (optional)" value={author} onChangeText={setAuthor} />
        <View style={styles.row}>
          <View style={styles.flex}>
            <TextField
              tone="paper"
              label="Total pages"
              value={total}
              onChangeText={setTotal}
              keyboardType="number-pad"
            />
          </View>
          <View style={styles.flex}>
            <TextField
              tone="paper"
              label="You're on page"
              value={current}
              onChangeText={setCurrent}
              keyboardType="number-pad"
            />
          </View>
        </View>
      </View>
      <Button label="Save book" variant="ink" disabled={!valid} onPress={save} style={styles.save} />
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  flex: {
    flex: 1,
    minWidth: 0,
  },
  timer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: radii.pill,
    backgroundColor: colors.ink,
  },
  timerText: {
    fontVariant: ['tabular-nums'],
    fontSize: 13,
  },
  body: {
    gap: spacing.sm,
    marginTop: spacing.xxl,
  },
  prompt: {
    marginBottom: spacing.md,
  },
  pageButton: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: spacing.xl,
    borderRadius: radii.xl,
    borderWidth: 1.5,
    borderColor: '#D9CBB4',
    backgroundColor: colors.paperDeep,
  },
  pressed: {
    opacity: 0.8,
  },
  pageNumber: {
    fontSize: 64,
    lineHeight: 70,
  },
  goal: {
    gap: spacing.sm,
    marginTop: spacing.xl,
    padding: spacing.md,
    borderRadius: 20,
    backgroundColor: '#EADFCD',
  },
  goalTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  formTitle: {
    marginTop: spacing.lg,
  },
  form: {
    gap: spacing.md,
    marginTop: spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  save: {
    marginTop: spacing.lg,
  },
});
