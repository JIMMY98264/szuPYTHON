"""Recompute all features from course inputs and plot the short-query experiment."""
import json
from test import Test
import numpy as np
from matplotlib.figure import Figure
from matplotlib.colors import LinearSegmentedColormap

queries = ['a woman at home', 'ice cream', 'a portrait', 'a clothing store',
           'flying birds', 'two men', 'a vintage car', 'a panda',
           'a drawing', 'a painting']
extra = ['Mary Todd Lincoln', 'a woman restoring a painting', 'art', 'a museum', 'a bicycle']

def main():
    t = Test()
    root = t.root
    scores = t.model.similarity(t.images, t.texts)
    short = t.model.encode_text(queries + extra) @ t.images.T
    with np.load(root / 'demo_data/reference.npz') as ref:
        errors = [float(np.abs(a - ref[k + '_embeddings']).max())
                  for a, k in [(t.images, 'image'), (t.texts, 'text')]]
    ranks = [list(t.model.rank(row)).index(i)+1 for i,row in enumerate(short[:10])]
    summary = dict(max_errors=errors, loss=t.model.contrastive_loss(t.images, t.texts),
                   i2t=(scores.argmax(1)+1).tolist(), t2i=(scores.argmax(0)+1).tolist(),
                   ranks=ranks, matrix=scores.tolist(), probes={})
    print(errors, summary['i2t'],summary['t2i'],ranks)
    for q,row in zip(queries+extra,short):
        order = t.model.rank(row)
        print(q, [(int(i)+1, round(float(row[i]),4)) for i in order[:3]])
        summary['probes'][q]=row.tolist()
    (root/'metrics.json').write_text(json.dumps(summary,indent=2))
    fig=Figure(figsize=(10,4.6),layout='constrained')
    a,b=fig.subplots(1,2)
    cmap=LinearSegmentedColormap.from_list('sea',['#f3f6fa','#a6d6d0','#086d70','#133446'])
    a.imshow(scores,cmap=cmap,vmin=.35,vmax=.88)
    for i,j in np.ndindex(scores.shape):
        a.text(j,i,f'{scores[i,j]:.2f}',ha='center',va='center',fontsize=8,
               color='white' if scores[i,j]>.63 else '#103e51')
    ids=[f'{i+1:02}' for i in range(10)]
    a.set(xticks=range(10),yticks=range(10),xticklabels=ids,yticklabels=ids,
          xlabel='Text ID',ylabel='Image ID')
    a.set_title('A   /   Paired cosine scores',loc='left',pad=12,weight='bold')
    b.set_title('B   /   Short queries',loc='left',pad=12,weight='bold')
    for i,row in enumerate(short[:10]):
        rival=np.delete(row,i).max()
        b.plot([rival,row[i]],[i,i],color='#9eb1bd',lw=2)
        b.scatter(rival,i,c='#bb3837',marker='x',s=48,label='Best rival' if i==0 else None)
        b.scatter(row[i],i,c='#007477',s=50,label='Target' if i==0 else None)
    b.set(yticks=range(10),yticklabels=queries,ylim=(9.7,-.7),xlabel='Cosine similarity')
    b.xaxis.grid(alpha=.2)
    b.legend(loc='lower center',bbox_to_anchor=(.5,-.28),ncol=2,frameon=False)
    for ax in [a,b]:
        ax.spines[:].set_visible(False)
        ax.tick_params(length=0,pad=5)
    fig.savefig(root/'report/figs/evaluation.pdf')

if __name__ == '__main__':
    main()
