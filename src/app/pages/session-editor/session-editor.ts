import { Component, ChangeDetectionStrategy, inject, OnInit, signal, computed, ViewChild, ElementRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { SessionService } from '../../services/session.service';
import { AppRoutes } from '../../enums/routes.enum';
import { TagService } from '../../services/tag.service';
import { FormsModule } from '@angular/forms';
import { CdkDrag, CdkDropList, CdkDragHandle, CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { LucideX, LucideSave, LucideGripVertical, LucideArrowLeft, LucideCopy } from '@lucide/angular';
import { SessionItem, SectionItem, ComparisonItem, ScaleItem, ArpeggioItem, ChordItem, ChordProgressionItem, HarmonicGridItem, HarmonicSection, HarmonicBar, HarmonicBeat, TimelineItem, TimelineLayer, ModalInterchangeItem, FretboardItem, KeyProgressionItem, TabItem, CircleOfFifthsItem, LinksItem } from '../../models/session.model';
import { SectionEditorComponent } from '../../components/section-editor/section-editor.component';
import { ItemSelectorComponent, ItemType } from '../../components/item-selector/item-selector.component';
import { ComparisonTableComponent } from '../../components/comparison-table/comparison-table.component';
import { ScaleVisualizationComponent } from '../../components/scale-visualization/scale-visualization.component';
import { ChordProgressionComponent } from '../../components/chord-progression/chord-progression.component';
import { HarmonicGridComponent } from '../../components/harmonic-grid/harmonic-grid.component';
import { TimelineVisualizationComponent } from '../../components/timeline-visualization/timeline-visualization.component';
import { ModalInterchangeComponent } from '../../components/modal-interchange/modal-interchange.component';
import { FretboardEditorComponent } from '../../components/fretboard-editor/fretboard-editor.component';
import { ChordProgressionNameDialogComponent } from '../../components/section-editor/dialogs/chord-progression-name-dialog.component';
import { SessionGroupLinksComponent } from '../../components/session-group-links/session-group-links.component';
import { ConfirmService } from '../../services/confirm.service';
import { fadeSlideUp } from '../../animations';
import { KeyProgressionComponent } from '../../components/key-progression/key-progression';
import { FretboardEditorNameDialogComponent } from "../../components/section-editor/dialogs/fretboard-editor-name-dialog.component";
import { TabEditorComponent } from '../../components/tab-editor/tab-editor.component';
import { CircleOfFifthsComponent } from '../../components/circle-of-fifths/circle-of-fifths.component';
import { SessionItemClipboardService } from '../../services/session-item-clipboard.service';
import { PageHeaderComponent } from '../../components/page-header/page-header.component';
import { IndexLinksComponent } from '../../components/index-links/index-links.component';
import { SessionLinksItemComponent } from '../../components/session-links-item/session-links-item.component';

@Component({
  selector: 'session-editor-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, CdkDrag, CdkDropList, CdkDragHandle, PageHeaderComponent, LucideX, LucideSave, LucideGripVertical, LucideArrowLeft, LucideCopy, SectionEditorComponent, ItemSelectorComponent, ComparisonTableComponent, ScaleVisualizationComponent, ChordProgressionComponent, HarmonicGridComponent, TimelineVisualizationComponent, ModalInterchangeComponent, FretboardEditorComponent, ChordProgressionNameDialogComponent, SessionGroupLinksComponent, KeyProgressionComponent, FretboardEditorNameDialogComponent, TabEditorComponent, CircleOfFifthsComponent, SessionLinksItemComponent, IndexLinksComponent],
  templateUrl: './session-editor.component.html',
  animations: [fadeSlideUp],
  styles: [`
    .drag-item-wrapper {
      position: relative;
      display: flex;
      align-items: flex-start;
      gap: 0.5rem;
      scroll-margin-top: 6rem;
    }

    .drag-handle {
      cursor: grab;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 0.5rem;
      color: oklch(var(--bc) / 0.4);
      transition: color 0.2s;
      flex-shrink: 0;
      margin-top: 0.5rem;
    }

    .drag-handle:hover {
      color: oklch(var(--bc) / 0.7);
    }

    .drag-handle:active {
      cursor: grabbing;
    }

    .item-content {
      flex: 1;
      min-width: 0;
    }

    .cdk-drag-preview {
      opacity: 0.8;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
      border-radius: 0.5rem;
    }

    .cdk-drag-placeholder {
      opacity: 0.3;
      border: 2px dashed oklch(var(--bc) / 0.3);
      border-radius: 0.5rem;
      background: oklch(var(--b1));
    }

    .cdk-drag-animating {
      transition: transform 250ms cubic-bezier(0, 0, 0.2, 1);
    }

    .cdk-drop-list-dragging .drag-item-wrapper:not(.cdk-drag-placeholder) {
      transition: transform 250ms cubic-bezier(0, 0, 0.2, 1);
    }

    :host ::ng-deep .card-body {
      padding: 1rem var(--card-p, 1.5rem) 0.5rem var(--card-p, 1.5rem);
    }
  `]
})
export class SessionEditorPage implements OnInit {
  private sessionService = inject(SessionService);
  private tagService = inject(TagService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private confirmService = inject(ConfirmService);
  clipboard = inject(SessionItemClipboardService);

  @ViewChild('itemsContainer') itemsContainer?: ElementRef<HTMLDivElement>;

  routes = AppRoutes;

  sessionId = signal<string>('');
  groupId = signal<string | undefined>(undefined);
  groupName = signal<string | undefined>(undefined);
  groupSessions = signal<{ id: string; title: string }[]>([]);
  returnView = signal<'card' | 'table'>('card');
  title = signal<string>('');
  sessionTags = signal<string[]>([]);
  items = signal<SessionItem[]>([]);
  editingItemId = signal<string | null>(null);
  saving = signal(false);
  notFound = signal(false);

  tagQuery = signal('');
  tagDropdownOpen = signal(false);
  chordProgressionDialogOpen = signal(false);
  chordProgressionViewMode = signal<'chords' | 'positions'>('chords');

  fretboardNameDialogOpen = signal(false);
  fretboardNameDialogTitle = signal('');

  tagSuggestions = computed(() => {
    const query = this.tagQuery().toLowerCase();
    const used = this.sessionTags();
    return this.tagService.tags().filter(
      t => !used.includes(t.name) && t.name.toLowerCase().includes(query)
    );
  });

  allGroups = computed(() => this.sessionService.groups());
  allSessions = computed(() => this.sessionService.sessions());

  copyItem(item: SessionItem): void {
    this.clipboard.copy([item]);
  }

  pasteItems(): void {
    if (!this.clipboard.hasItems()) return;
    this.items.set(this.clipboard.pasteInto(this.items()));
  }

  async ngOnInit() {
    await this.tagService.loadTags();

    // Sottoscrivi ai cambiamenti dei parametri della route
    // Questo permette di ricaricare la sessione quando si naviga tra sessioni diverse
    this.route.paramMap.subscribe(async (params) => {
      const id = params.get('id');
      const view = this.route.snapshot.queryParamMap.get('view');
      this.returnView.set(view === 'table' ? 'table' : 'card');

      if (!id || id === 'new') {
        this.title.set('Nuova sessione');
        this.sessionId.set('');
        this.groupId.set(undefined);
        this.groupName.set(undefined);
        this.groupSessions.set([]);
        this.sessionTags.set([]);
        this.items.set([]);
        this.notFound.set(false);
        return;
      }

      this.sessionId.set(id);
      const session = await this.sessionService.getSession(id);

      if (!session) {
        this.notFound.set(true);
        return;
      }

      this.notFound.set(false);
      this.title.set(session.title);
      this.groupId.set(session.groupId);
      this.sessionTags.set(session.tags);
      this.items.set(session.items || []);

      await Promise.all([
        this.sessionService.loadGroups(),
        this.sessionService.loadSessions()
      ]);

      // Carica info gruppo se presente
      if (session.groupId) {
        await this.loadGroupInfo(session.groupId);
      } else {
        // Resetta info gruppo se la sessione non appartiene a nessun gruppo
        this.groupName.set(undefined);
        this.groupSessions.set([]);
      }
    });
  }

  private async createNewSession() {
    const id = await this.sessionService.createSession(this.title());
    this.sessionId.set(id);

    // Salva anche i tag e gli items se presenti
    if (this.sessionTags().length > 0 || this.items().length > 0) {
      await this.sessionService.updateSession(id, {
        tags: this.sessionTags(),
        items: this.items()
      });
    }

    this.router.navigate(['/sessions', id]);
  }

  async save(): Promise<void> {
    const id = this.sessionId();
    this.saving.set(true);
    try {
      if (!id) {
        await this.createNewSession();
      } else {
        await this.sessionService.updateSession(id, {
          title: this.title(),
          tags: this.sessionTags(),
          items: this.items()
        });
      }
    } finally {
      this.saving.set(false);
      this.navigateBack();
    }
  }

  goBack() {
    this.navigateBack();
  }

  async loadGroupInfo(groupId: string) {
    const group = this.sessionService.groups().find(g => g.id === groupId);
    if (group) {
      this.groupName.set(group.name);

      // Ottieni tutte le sessioni del gruppo
      const sessionsInGroup = this.sessionService.getSessionsInGroup(groupId);
      this.groupSessions.set(
        sessionsInGroup.map(s => ({ id: s.id, title: s.title }))
      );
    }
  }

  private navigateBack() {
    const groupId = this.groupId();
    if (groupId && this.returnView() === 'card') {
      this.router.navigate(['/sessions'], { queryParams: { openGroup: groupId, view: this.returnView() } });
    } else {
      this.router.navigate(['/sessions'], { queryParams: { view: this.returnView() } });
    }
  }

  addTagFromInput(event: Event) {
    event.preventDefault();
    const tag = this.tagQuery().trim();
    if (!tag) return;
    this.selectTag(tag);
  }

  selectTag(name: string) {
    if (this.sessionTags().includes(name)) {
      this.tagQuery.set('');
      return;
    }
    this.sessionTags.update(tags => [...tags, name]);

    const existsGlobally = this.tagService.tags().some(t => t.name === name);
    if (!existsGlobally) {
      this.tagService.createTag(name).catch(e => console.error('createTag error:', e));
    }
    this.tagQuery.set('');
    this.tagDropdownOpen.set(false);
  }

  onTagBlur() {
    setTimeout(() => this.tagDropdownOpen.set(false), 150);
  }

  removeTag(tag: string, event: Event) {
    event.stopPropagation();
    this.sessionTags.update(tags => tags.filter(t => t !== tag));
  }

  addItem(type: ItemType) {
    const newOrder = this.items().length;
    const newId = `item_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

    if (type === 'section') {
      const newSection: SectionItem = {
        id: newId,
        type: 'section',
        order: newOrder,
        title: '',
        content: ''
      };
      this.items.update(items => [...items, newSection]);
      this.editingItemId.set(newId);
    } else if (type === 'comparison') {
      const newComparison: ComparisonItem = {
        id: newId,
        type: 'comparison',
        order: newOrder,
        items: []
      };
      this.items.update(items => [...items, newComparison]);
    } else if (type === 'scale') {
      const newScale: ScaleItem = {
        id: newId,
        type: 'scale',
        order: newOrder,
        config: {
          tuning: [],
          root: '',
          labelMode: 'note',
          colorMode: 'all',
          showChordDegrees: false,
          noteOpacity: 0.9,
          startFret: 0,
          endFret: 12
        },
        noteVisibility: {}
      };
      this.items.update(items => [...items, newScale]);
    } else if (type === 'arpeggio') {
      const newArpeggio: ArpeggioItem = {
        id: newId,
        type: 'arpeggio',
        order: newOrder,
        config: {
          tuning: [],
          root: '',
          labelMode: 'note',
          colorMode: 'all',
          showChordDegrees: false,
          noteOpacity: 0.9,
          startFret: 0,
          endFret: 12
        },
        noteVisibility: {}
      };
      this.items.update(items => [...items, newArpeggio]);
    } else if (type === 'chord') {
      const newChord: ChordItem = {
        id: newId,
        type: 'chord',
        order: newOrder,
        config: {
          tuning: [],
          root: '',
          labelMode: 'note',
          colorMode: 'all',
          showChordDegrees: false,
          noteOpacity: 0.9,
          startFret: 0,
          endFret: 12
        },
        noteVisibility: {}
      };
      this.items.update(items => [...items, newChord]);
    } else if (type === 'chordprogression' || type === 'fretboarddiagram') {
      this.chordProgressionViewMode.set(type === 'fretboarddiagram' ? 'positions' : 'chords');
      this.chordProgressionDialogOpen.set(true);
    } else if (type === 'harmonicgrid') {
      const emptyBeat = (): HarmonicBeat => ({ chord: null, holdPrevious: false });
      const newBar = (): HarmonicBar => ({
        id: `bar_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        beats: [emptyBeat(), emptyBeat(), emptyBeat(), emptyBeat()]
      });
      const newSection: HarmonicSection = {
        id: `section_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        label: 'A',
        name: 'Strofa',
        bars: [newBar()]
      };
      const newHarmonicGrid: HarmonicGridItem = {
        id: newId,
        type: 'harmonicgrid',
        order: newOrder,
        title: 'Titolo',
        bpm: 80,
        sections: [newSection]
      };
      this.items.update(items => [...items, newHarmonicGrid]);
    } else if (type === 'timeline') {
      const defaultLayer: TimelineLayer = {
        id: `layer_${Date.now()}`,
        root: 'C',
        chordType: 'major', octave: 3,
        inversion: 'root', duration: 0.25,
        activeNotes: {}
      };
      const newTimeline: TimelineItem = {
        id: newId,
        type: 'timeline',
        order: newOrder,
        bpm: 30,
        tuning: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'],
        layers: [defaultLayer]
      };
      this.items.update(items => [...items, newTimeline]);
    } else if (type === 'modalinterchange') {
      const newModalInterchange: ModalInterchangeItem = {
        id: newId,
        type: 'modalinterchange',
        order: newOrder,
        root: 'C',
        selectedMode1: null,
        selectedMode2: null
      };
      this.items.update(items => [...items, newModalInterchange]);
    } else if (type === 'links') {
      const newLinks: LinksItem = {
        id: newId,
        type: 'links',
        order: newOrder,
        linkedSessionIds: []
      };
      this.items.update(items => [...items, newLinks]);
    } else if (type === 'fretboard') {
      // this.fretboardNameDialogTitle.set('Nuova tastiera');
      this.fretboardNameDialogOpen.set(true);
     /*  const newFretboard: FretboardItem = {
        id: newId,
        type: 'fretboard',
        title: '',
        order: newOrder,
        fretboardConfig: {
          fretShift: 0,
          fretboardColor: '#fff',
          tuning: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4']
        },
        notes: [],
        overlays: []
      };
      this.items.update(items => [...items, newFretboard]); */
    } else if (type === 'keyprogression') {
      const newKeyProgression: KeyProgressionItem = {
        id: newId,
        type: 'keyprogression',
        order: newOrder,
        /*         tonic: 'C',
                keyType: 'major' */
      };
      this.items.update(items => [...items, newKeyProgression]);
    } else if (type === 'tab') {
      const newTab: TabItem = {
        id: newId,
        type: 'tab',
        order: newOrder,
        notation: ''
      };
      this.items.update(items => [...items, newTab]);
    } else if (type === 'circleoffifths') {
      const newCircleOfFifths: CircleOfFifthsItem = {
        id: newId,
        type: 'circleoffifths',
        order: newOrder,
        selectedKey: 'C',
        showRelativeMinor: true,
        highlightDistance: 2,
        zoomLevel: 130,
        detailsPanelOpen: true
      };
      this.items.update(items => [...items, newCircleOfFifths]);
    }

    // Scroll to the newly added item
    /* setTimeout(() => { */
    const container = this.itemsContainer?.nativeElement;
    if (container && container.lastElementChild) {
      container.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    /*   }, 150); */
  }

  handleChordProgressionNameConfirm(title: string) {
    const newOrder = this.items().length;
    const newId = `item_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

    const newChordProgression: ChordProgressionItem = {
      id: newId,
      type: 'chordprogression',
      order: newOrder,
      title: title,
      chords: [],
      positions: [],
      viewMode: this.chordProgressionViewMode()
    };
    this.items.update(items => [...items, newChordProgression]);
    this.chordProgressionDialogOpen.set(false);

    // Scroll to the newly added item
    setTimeout(() => {
      const container = this.itemsContainer?.nativeElement;
      if (container && container.lastElementChild) {
        container.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }, 150);
  }

  handleFretboardNameConfirm(title: string) {
    const newOrder = this.items().length;
    const newId = `item_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    const newFretboardItem: FretboardItem = {
      id: newId,
      type: 'fretboard',
      order: newOrder,
      title: title,
      fretboardConfig: {
        fretShift: 0,
        fretboardColor: '#fff',
        tuning: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4']
      },
      notes: [],
      overlays: []
    };
    this.items.update(items => [...items, newFretboardItem]);
    this.fretboardNameDialogOpen.set(false);
  }

  updateSection(itemId: string, data: { title: string; content: string }) {
    this.items.update(items =>
      items.map(item => {
        if (item.id === itemId && item.type === 'section') {
          return { ...item, title: data.title, content: data.content } as SectionItem;
        }
        return item;
      })
    );
    this.editingItemId.set(null);
  }

  updateComparison(itemId: string, updatedComparison: ComparisonItem) {
    this.items.update(items =>
      items.map(item => {
        if (item.id === itemId && item.type === 'comparison') {
          return { ...updatedComparison, id: itemId };
        }
        return item;
      })
    );
  }
  updateTimelineItem(itemId: string, updatedTimeline: TimelineItem) {
    this.items.update(items =>
      items.map(item => {
        if (item.id === itemId && item.type === 'timeline') {
          return updatedTimeline;
        }
        return item;
      })
    );
  }
  updateScale(itemId: string, updatedItem: ScaleItem | ArpeggioItem | ChordItem) {
    this.items.update(items =>
      items.map(item => {
        if (item.id === itemId && (item.type === 'scale' || item.type === 'arpeggio' || item.type === 'chord')) {
          return { ...updatedItem, id: itemId };
        }
        return item;
      })
    );
  }

  cloneScale(clonedItem: ScaleItem | ArpeggioItem | ChordItem) {
    const newId = `item_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    const newOrder = this.items().length;

    const newItem = {
      ...clonedItem,
      id: newId,
      order: newOrder
    };

    this.items.update(items => [...items, newItem]);
  }

  updateChordProgression(itemId: string, updatedProgression: ChordProgressionItem) {
    this.items.update(items =>
      items.map(item => {
        if (item.id === itemId && item.type === 'chordprogression') {
          return { ...updatedProgression, id: itemId };
        }
        return item;
      })
    );
  }

  updateHarmonicGrid(itemId: string, updatedGrid: HarmonicGridItem) {
    this.items.update(items =>
      items.map(item => item.id === itemId && item.type === 'harmonicgrid'
        ? { ...updatedGrid, id: itemId }
        : item)
    );
  }

  updateModalInterchange(itemId: string, updatedModalInterchange: ModalInterchangeItem) {
    this.items.update(items =>
      items.map(item => {
        if (item.id === itemId && item.type === 'modalinterchange') {
          return { ...updatedModalInterchange, id: itemId };
        }
        return item;
      })
    );
  }

  updateFretboardItem(itemId: string, updatedFretboard: FretboardItem) {
    this.items.update(items =>
      items.map(item => {
        if (item.id === itemId && item.type === 'fretboard') {
          return { ...updatedFretboard, id: itemId };
        }
        return item;
      })
    );
  }

  updateKeyProgression(itemId: string, updatedKeyProgression: KeyProgressionItem) {
    this.items.update(items =>
      items.map(item => {
        if (item.id === itemId && item.type === 'keyprogression') {
          return { ...item, ...updatedKeyProgression, id: itemId };
        }
        return item;
      })
    );
  }

  updateTab(itemId: string, updatedTab: Partial<TabItem>) {
    this.items.update(items =>
      items.map(item => {
        if (item.id === itemId && item.type === 'tab') {
          return { ...item, ...updatedTab, id: itemId };
        }
        return item;
      })
    );
  }

  updateCircleOfFifths(itemId: string, updatedItem: CircleOfFifthsItem) {
    this.items.update(items =>
      items.map(item => {
        if (item.id === itemId && item.type === 'circleoffifths') {
          return { ...item, ...updatedItem, id: itemId };
        }
        return item;
      })
    );
  }

  updateLinksItem(itemId: string, updatedItem: LinksItem) {
    this.items.update(items =>
      items.map(item => {
        if (item.id === itemId && item.type === 'links') {
          return { ...item, ...updatedItem, id: itemId };
        }
        return item;
      })
    );
  }

  cloneFretboard(clonedItem: FretboardItem) {
    const newId = `item_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    const newOrder = this.items().length;

    const newItem = {
      ...clonedItem,
      id: newId,
      order: newOrder
    };

    this.items.update(items => [...items, newItem]);
  }

  deleteItem(itemId: string) {
    this.confirmService.show(
      'Elimina elemento?',
      'Sei sicuro di voler eliminare questo elemento?',
      () => {
        this.items.update(items => {
          const filtered = items.filter(item => item.id !== itemId);
          return filtered.map((item, index) => ({ ...item, order: index }));
        });

        if (this.editingItemId() === itemId) {
          this.editingItemId.set(null);
        }
      }
    );
  }

  removeItemSilently(itemId: string) {
    this.items.update(items => {
      const filtered = items.filter(item => item.id !== itemId);
      return filtered.map((item, index) => ({ ...item, order: index }));
    });

    if (this.editingItemId() === itemId) {
      this.editingItemId.set(null);
    }
  }

  onItemDrop(event: CdkDragDrop<SessionItem[]>) {
    if (event.previousIndex === event.currentIndex) {
      return;
    }

    const itemsArray = [...this.items()];
    moveItemInArray(itemsArray, event.previousIndex, event.currentIndex);

    const reorderedItems = itemsArray.map((item, index) => ({
      ...item,
      order: index
    }));

    this.items.set(reorderedItems);
  }
}