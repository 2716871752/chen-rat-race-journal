(() => {
  const readings = {
    a: {
      title: '我不想卷，只想躺平',
      image: 'a-0.webp',
      slug: 'answer-1-aaa',
      prompt: '如果今晚能安心歇一会儿，你最想暂时放下哪件事？也可以写写，谁曾在你累的时候陪你坐过一会儿。'
    },
    b: {
      title: '我就是卷王',
      image: 'b-0.webp',
      slug: 'answer-2-aab',
      prompt: '回想一件让你打心底高兴的事。抛开名次，当时具体是哪一刻、哪个人，让你觉得这番功夫值得？'
    },
    c: {
      title: '别人都卷，我不卷不行啊',
      image: 'c-0.webp',
      slug: 'answer-3-aac',
      prompt: '最近哪一次，你看见大家都往前赶，也跟着加快了脚步？写下当时最担心的事，以及今天能做的一小步。'
    }
  };

  const requested = new URLSearchParams(location.search).get('from');
  const chapter = Object.prototype.hasOwnProperty.call(readings, requested) ? requested : 'general';
  const reading = readings[chapter];
  const byId = id => document.getElementById(id);
  byId('reading-art').src = '../assets/' + (reading ? reading.image : 'coffee-cat-resting.webp');
  if (reading) {
    byId('context-label').textContent = '此篇读后';
    byId('reading-title').textContent = reading.title;
    byId('reading-link').href = '../rat-race/' + reading.slug + '/';
    byId('reading-link').firstChild.textContent = '回到刚读的文章 ';
    byId('writing-prompt').textContent = reading.prompt;
    document.title = '读后手记 · ' + reading.title + ' · 内卷手记';
  }

  const storageKey = 'chen.rat-race-journal.note.v1.' + chapter;
  const field = byId('journal-text');
  const status = byId('journal-status');
  const save = byId('save-note');
  const askDelete = byId('ask-delete');
  const panel = byId('delete-panel');
  const keep = byId('keep-note');
  let saved = null;
  let conflictSeen;
  let readFailed = false;

  function announce(message, error = false) {
    if (status.textContent !== message) status.textContent = message;
    status.toggleAttribute('data-error', error);
  }

  function updateControls() {
    save.disabled = !field.value.trim();
    askDelete.hidden = saved === null;
  }

  function loadText(value) {
    saved = value;
    conflictSeen = undefined;
    field.value = value ?? '';
    panel.hidden = true;
    updateControls();
  }

  field.disabled = false;
  try {
    loadText(localStorage.getItem(storageKey));
    if (saved !== null) announce('已打开上次保存的手记。');
  } catch {
    readFailed = true;
    updateControls();
    announce('浏览器暂时无法读取本地手记。你可以先写下内容，并在离开前复制留存。', true);
  }

  field.addEventListener('input', () => {
    panel.hidden = true;
    conflictSeen = undefined;
    updateControls();
    if (readFailed) {
      announce('当前浏览器无法读取本地存储。离开前请保存或复制文字。', true);
    } else if (field.value === (saved ?? '')) {
      announce(saved === null ? '' : '与已保存的手记相同。');
    } else if (saved !== null && !field.value.trim()) {
      announce('文字已清空。要移除已保存的手记，请选择“删除手记”。');
    } else {
      announce('有尚未保存的文字。');
    }
  });

  // Re-read immediately before a change so another tab's edit is never replaced silently.
  function canChange(action) {
    const current = localStorage.getItem(storageKey);
    readFailed = false;
    if (current !== saved && conflictSeen !== current) {
      conflictSeen = current;
      announce('本篇手记已在其他标签页更改。若仍要' + action + '，请再次确认。', true);
      return false;
    }
    return true;
  }

  save.addEventListener('click', () => {
    if (!field.value.trim()) return;
    try {
      if (!canChange('保存当前文字')) return;
      localStorage.setItem(storageKey, field.value);
      loadText(field.value);
      announce('已保存到当前浏览器。');
    } catch {
      announce('保存失败，当前文字仍在此页。请重试，或先复制文字再离开。', true);
    }
  });

  askDelete.addEventListener('click', () => {
    panel.hidden = false;
    keep.focus();
  });
  function cancelDelete() {
    panel.hidden = true;
    askDelete.focus();
  }
  keep.addEventListener('click', cancelDelete);
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape') cancelDelete();
  });
  byId('delete-note').addEventListener('click', () => {
    try {
      if (!canChange('删除')) return;
      localStorage.removeItem(storageKey);
      loadText(null);
      announce('本篇手记已删除。');
      field.focus();
    } catch {
      announce('删除失败。当前文字仍在此页，你可以稍后重试。', true);
    }
  });

  window.addEventListener('storage', event => {
    if (event.key !== storageKey && event.key !== null) return;
    if (field.value !== (saved ?? '')) {
      announce('另一标签页更改了已保存的手记。你正在写的文字仍在此页。');
      return;
    }
    loadText(event.newValue);
    announce(saved === null ? '另一标签页已清除这篇手记。' : '已显示另一标签页保存的文字。');
  });
})();
