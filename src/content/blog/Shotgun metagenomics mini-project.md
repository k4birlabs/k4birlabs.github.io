---
title: "From Sequencing Reads to Microbial Profiles: A Practical Shotgun Metagenomics Mini-Project"
description: "A personal learning project that takes raw shotgun metagenomic reads from an ATCC mock community (SRR8359173) through quality control, Kraken2, Bracken, and visualization to build a taxonomic profile. "
pubDate: 2026-11-30
author: "Kabir"
tags: ['METAGENOMICS', 'SHOTGUN METAGENOMICS', 'KRAKEN2', 'BRACKEN', 'BV-BRC', 'ATCC MSA-1003']
---

## From Sequencing Reads to Microbial Profiles: A Practical Shotgun Metagenomics Mini-Project

## Introduction

I've been wanting to explore metagenomics and get a little more familiar with the bioinformatics behind it. So, I decided to work with a publicly available ATCC mock microbial community and try building a taxonomic profile from its sequencing data.

Shotgun Metagenomics is the study of genetic material collected directly from a sample containing multiple microorganisms, rather than studying each organism separately. Why is it called shotgun metagenomics? Because, like a shotgun firing multiple pellets at once, DNA from the entire microbial community is broken into many random fragments and sequenced together, rather than targeting a specific gene. Taxonomic profiling uses these sequencing reads to identify and estimate the abundance of different microorganisms.

The idea was simple: take raw sequencing reads, run them through a taxonomic classification workflow, and see what the resulting microbial community looks like.

Here's what I did.

## 1. The dataset

I selected the ATCC MSA-1003 mock microbial community, which contains genomic DNA from 20 known bacterial species.

Unlike an unknown environmental sample, a mock community has a predefined composition. This makes it particularly interesting for a learning exercise because we have an idea of what the final microbial profile should contain.

I obtained the sequencing data from the NCBI Sequence Read Archive (SRA).

A few details about the dataset:

Sample: ATCC MSA-1003

SRA accession: SRR8359173

Sequencing strategy: Whole-genome shotgun

Layout: Paired-end

Read length: 125 bp per mate

The data consisted of millions of short DNA sequences, which were ready for downstream analysis.

## 2. The workflow

Rather than setting up a local bioinformatics environment and downloading large reference databases, I used the BV-BRC Taxonomic Classification Service.

The overall workflow was:

SRA data → Quality control → Kraken2 → Bracken → Alpha diversity → Visualization

A few tools were involved along the way:

FastQC and MultiQC: Used to inspect sequencing quality, read length, GC content and other quality parameters.

Kraken2: Classified sequencing reads against a reference database.

Bracken: Estimated taxonomic abundance using Kraken2 results.

Krona, Sankey and treemap: Used to explore and visualize the resulting microbial profile.

## 3. What did the results look like?

### Sequencing quality and classification

Before proceeding, I inspected the downloaded FASTQ data. The files were valid, contained 5,019,157 paired-end spots, and had a consistent read length of 125 bp.

Kraken2 subsequently classified the majority of the sequencing data.

<div class="classification-chart">
<svg xmlns="http://www.w3.org/2000/svg" width="420" height="130" viewBox="0 0 420 130" role="img" aria-label="Classification summary: 98.79% classified, 1.21% unclassified">
  <text x="210" y="18" text-anchor="middle" font-size="13" font-weight="bold" fill="#14231f">Classification summary (n = 5,019,157 paired reads)</text>
  <rect x="30" y="45" width="339" height="26" rx="4" fill="#4c72b0"/>
  <rect x="369" y="45" width="4" height="26" rx="2" fill="#dd8452"/>
  <text x="200" y="63" text-anchor="middle" font-size="12" fill="#ffffff">Classified 98.79%</text>
  <text x="388" y="63" text-anchor="start" font-size="10" fill="#14231f">1.21%</text>
  <rect x="30" y="90" width="12" height="12" fill="#4c72b0"/>
  <text x="48" y="100" font-size="11" fill="#14231f">Classified (98.79%)</text>
  <rect x="200" y="90" width="12" height="12" fill="#dd8452"/>
  <text x="218" y="100" font-size="11" fill="#14231f">Unclassified (1.21%)</text>
</svg>
</div>

That's a fairly high classification proportion. However, classification does not automatically mean that every read has been assigned to the correct species.

### Bracken abundance estimates

Bracken produced the following prominent species-level estimates:

<div class="abundance-chart">
<style>
.abundance-chart{max-width:760px;margin:14px 0}
.abundance-chart .leg{font-size:.9rem;margin:10px 0}
.abundance-chart .leg b{display:inline-block;width:12px;height:12px;border-radius:2px;vertical-align:-1px;margin:0 5px 0 12px}
.abundance-chart .leg b:first-child{margin-left:0}
.abundance-chart .row{display:grid;grid-template-columns:150px 1fr;gap:8px;align-items:center;margin:12px 0;font-size:.93rem}
.abundance-chart .bars div{height:12px;border-radius:2px;margin:2px 0;min-width:2px}
.abundance-chart .k{background:#c9822b}
.abundance-chart .br{background:#1b7f6b}
.abundance-chart .bars small{color:#5b6b66}
.abundance-chart .row.big .bars small{color:#14231f;font-weight:600}
@media(max-width:520px){.abundance-chart .row{grid-template-columns:1fr;gap:2px}}
</style>
<div class="leg"><b class="k"></b>Kraken2 raw %<b class="br"></b>Bracken final %</div>
<div id="abundance-chart-bars"></div>
<script>
(function(){
  var d=[["E. coli",0.27,23.15],["C. sphaeroides",21.68,22.25],["S. epidermidis",12.74,16.48],["P. gingivalis",11.51,11.93],["S. mutans",10.37,11.17],["B. cereus",0.09,4.22],["C. beijerinckii",2.0,3.04],["P. aeruginosa",0.65,2.72]];
  var h="";d.forEach(function(r){h+='<div class="row'+(r[2]/Math.max(r[1],.01)>5?' big':'')+'"><span><i>'+r[0]+'</i></span><div class="bars"><div class="k" style="width:'+(r[1]*3.9)+'%" title="Kraken2 '+r[1]+'%"></div><div class="br" style="width:'+(r[2]*3.9)+'%" title="Bracken '+r[2]+'%"></div><small>'+r[1]+'% → '+r[2]+'%</small></div></div>'});
  document.getElementById("abundance-chart-bars").innerHTML=h;
})();
</script>
</div>

These are estimated relative abundances, not direct measurements of bacterial proportions.

### An interesting observation: Kraken2 vs Bracken

One result that caught my attention was the difference in Escherichia coli abundance reported by Kraken2 and Bracken.

Kraken2 directly classified only 13,782 spots as E. coli, whereas Bracken estimated approximately 1.15 million reads.

Why such a big difference?

Kraken2 assigns reads based on sequence matches. However, some DNA sequences are very similar across closely related organisms. In this case, many reads could not be confidently distinguished between Escherichia coli and related organisms such as Shigella. These reads were therefore assigned to broader taxonomic groups, particularly Enterobacteriaceae.

Bracken takes this a step further. Using information from the reference database and the Kraken2 results, it estimates how these broadly classified reads may be distributed among individual species.

This explains why Bracken reported a much higher E. coli abundance than the number of reads directly assigned by Kraken2.

The important distinction: Kraken2 reports where reads were directly classified, while Bracken estimates where some of those reads most likely originated. Therefore, the Bracken estimate should not be interpreted as 1.15 million reads being directly identified as E. coli.

## 4. Visualizing the microbial community

Numbers and classification reports are useful, but I also wanted to explore different ways of presenting the results.

I used three visualization approaches:

Krona: An interactive radial chart that allows exploration of the taxonomic hierarchy, from broader groups to individual species.

Sankey diagram: Shows the distribution of taxa across connected taxonomic levels using flows of varying widths.

Treemap: Uses nested rectangles to display taxonomic groups and their estimated abundance.

Each offers a slightly different perspective on the same microbial community.

<div style="margin:14px 0;">
  <iframe src="/visualizations/Krona%20visualization.html" width="100%" height="620" style="border:1px solid #d6dfda;border-radius:8px;" title="Krona visualization"></iframe>
</div>

<p><a href="/visualizations/Krona%20visualization.html">Open Krona visualization in a new tab</a></p>

<div style="margin:14px 0;">
  <iframe src="/visualizations/Sankey%20diagram.html" width="100%" height="620" style="border:1px solid #d6dfda;border-radius:8px;" title="Sankey diagram"></iframe>
</div>

<p><a href="/visualizations/Sankey%20diagram.html">Open Sankey diagram in a new tab</a></p>

<div style="margin:14px 0;">
  <iframe src="/visualizations/Taxonomic%20treemap.html" width="100%" height="620" style="border:1px solid #d6dfda;border-radius:8px;" title="Taxonomic treemap"></iframe>
</div>

<p><a href="/visualizations/Taxonomic%20treemap.html">Open taxonomic treemap in a new tab</a></p>

## 5. Takeaways and conclusion

This was a personal learning project rather than a formal research study. I worked with an archived sequencing dataset from a public repository instead of collecting and sequencing a biological sample myself.

Despite its relatively small scope, the project allowed me to follow sequencing data from raw FASTQ files to a taxonomic profile. It also helped me connect concepts I had previously encountered separately, including reference databases, sequence classification, abundance estimation and microbial diversity.

There is obviously much more to metagenomics than what I have explored here, but this was a good place to start. For me, the real value of this exercise was getting to work through the bioinformatics workflow firsthand and better understand how these tools help make sense of complex microbial communities.

## Data and resources

[NCBI SRA – SRR8359173](https://www.ncbi.nlm.nih.gov/sra/?term=SRR8359173)

[ATCC MSA-1003 – NCBI BioProject](https://www.ncbi.nlm.nih.gov/bioproject/510527)

[BV-BRC Taxonomic Classification Service](https://www.bv-brc.org/docs/quick_references/services/taxonomic_classification_service.html)
